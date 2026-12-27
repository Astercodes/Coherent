import { blobToBase64, postJson } from "@/lib/api";
import type { Deck, Slide } from "./types";

export const MAX_SLIDES = 40;
export const DECK_TYPES = ".pdf,.pptx,.png,.jpg,.jpeg,.webp";

/** Something about the file that the person can put right. */
export class DeckError extends Error {}

const WIDTH = 1280;
const HEIGHT = 720;
const extension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = Math.round(width);
  el.height = Math.round(height);
  return el;
}

const toJpeg = (el: HTMLCanvasElement, quality = 0.85) =>
  new Promise<Blob>((resolve, reject) => el.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The slide couldn't be drawn."))), "image/jpeg", quality));

const tooMany = (count: number) => {
  if (count > MAX_SLIDES) throw new DeckError(`That has ${count} slides. Bring up to ${MAX_SLIDES}.`);
  if (!count) throw new DeckError("There are no slides in that file.");
};

type Progress = (done: number, of: number) => void;

async function readPdf(file: File, onProgress: Progress): Promise<Slide[]> {
  const [pdfjs, { default: workerSrc }] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    tooMany(pdf.numPages);
    const slides: Slide[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const sheet = await pdf.getPage(n);
      const size = sheet.getViewport({ scale: 1 });
      // Tall pages, such as a one-pager, are kept sharp enough to read.
      const viewport = sheet.getViewport({ scale: Math.min(WIDTH / size.width, 1600 / size.height) });
      const el = canvas(viewport.width, viewport.height);
      await sheet.render({ canvas: el, viewport }).promise;
      const { items } = await sheet.getTextContent();
      const text = tidy(items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "")).join(""));
      slides.push({ title: "", text, image: await toJpeg(el) });
      sheet.cleanup();
      onProgress(n, pdf.numPages);
    }
    return slides;
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") throw new DeckError("That PDF has a password. Save a copy without one.");
    throw error;
  } finally {
    void task.destroy();
  }
}

async function loadViewer() {
  const [{ default: JSZip }, { default: Chart }] = await Promise.all([import("jszip"), import("chart.js/auto")]);
  // Loading the viewer overwrites the page's FileReader, which it and the rest of the app need.
  const { FileReader } = window;
  const { PPTXViewer } = await import("pptxviewjs");
  // It looks for these on the page.
  Object.assign(window, { FileReader, JSZip, Chart });
  return { PPTXViewer, JSZip };
}

async function readPowerPoint(file: File, onProgress: Progress): Promise<Slide[]> {
  const { PPTXViewer, JSZip } = await loadViewer();
  const data = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(data);
  const xml = async (path: string) => new DOMParser().parseFromString((await zip.file(path)?.async("text")) ?? "<x/>", "application/xml");
  const all = (doc: Document | Element, name: string) => [...doc.getElementsByTagName(name)];

  const presentation = await xml("ppt/presentation.xml");
  const links = new Map(all(await xml("ppt/_rels/presentation.xml.rels"), "Relationship").map((r) => [r.getAttribute("Id"), r.getAttribute("Target") ?? ""]));
  const paths = all(presentation, "p:sldId").map((s) => `ppt/${(links.get(s.getAttribute("r:id")) ?? "").replace(/^\/?(ppt\/)?/, "")}`);
  tooMany(paths.length);
  const size = all(presentation, "p:sldSz")[0];
  const ratio = Number(size?.getAttribute("cx")) / Number(size?.getAttribute("cy")) || 16 / 9;
  const [width, height] = ratio >= WIDTH / HEIGHT ? [WIDTH, WIDTH / ratio] : [HEIGHT * ratio, HEIGHT];

  // It measures the canvas on the page, so the canvas has to be on the page.
  const el = canvas(width, height);
  Object.assign(el.style, { position: "fixed", left: "-9999px", top: "0", width: `${Math.round(width)}px`, height: `${Math.round(height)}px` });
  document.body.append(el);
  const viewer = new PPTXViewer({ canvas: el, slideSizeMode: "fit" });
  try {
    await viewer.loadFile(data);
    const slides: Slide[] = [];
    for (const [i, path] of paths.entries()) {
      await viewer.renderSlide(i, el, { quality: "high" });
      const paragraphs = all(await xml(path), "a:p").map((p) => all(p, "a:t").map((t) => t.textContent).join(""));
      slides.push({ title: "", text: tidy(paragraphs.filter(Boolean).join(" \n ")), image: await toJpeg(el) });
      onProgress(i + 1, paths.length);
    }
    return slides;
  } finally {
    viewer.destroy();
    el.remove();
  }
}

async function readImages(files: File[], onProgress: Progress): Promise<Slide[]> {
  tooMany(files.length);
  const slides: Slide[] = [];
  for (const file of files) {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, WIDTH / picture.width, 1600 / picture.height);
    const el = canvas(picture.width * scale, picture.height * scale);
    const pen = el.getContext("2d")!;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, el.width, el.height);
    pen.drawImage(picture, 0, 0, el.width, el.height);
    picture.close();
    slides.push({ title: "", text: "", image: await toJpeg(el) });
    onProgress(slides.length, files.length);
  }
  return slides;
}

/** Turns a PDF, a PowerPoint or a set of pictures into slides, all in the browser. */
export async function openDeck(files: File[], onProgress: Progress): Promise<Deck> {
  const [first] = files;
  if (!first) throw new DeckError("Choose a file first.");
  try {
    const type = extension(first.name);
    const pictures = files.filter((f) => /^image\/(png|jpeg|webp)$/.test(f.type));
    const slides = type === "pdf" ? await readPdf(first, onProgress)
      : type === "pptx" ? await readPowerPoint(first, onProgress)
      : pictures.length ? await readImages(pictures.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), onProgress)
      : null;
    if (!slides) {
      throw new DeckError(/^(key|ppt|odp)$/.test(type)
        ? "That format can't be opened here. Save it as a PDF and add that."
        : "Add a PDF, a PowerPoint (.pptx) or pictures.");
    }
    return { name: first.name.replace(/\.[^.]+$/, ""), slides };
  } catch (error) {
    if (error instanceof DeckError) throw error;
    console.error(error);
    throw new DeckError(extension(first.name) === "pptx"
      ? "That PowerPoint couldn't be opened. Save it as a PDF and add that."
      : "That file couldn't be opened. It may be damaged.");
  }
}

const AT_ONCE = 6;

/** A smaller copy, still sharp enough for the AI to read. */
async function forReading(image: Blob) {
  const picture = await createImageBitmap(image);
  const scale = Math.min(1, 1024 / Math.max(picture.width, picture.height));
  const el = canvas(picture.width * scale, picture.height * scale);
  el.getContext("2d")!.drawImage(picture, 0, 0, el.width, el.height);
  picture.close();
  return blobToBase64(await toJpeg(el, 0.75));
}

/**
 * Has the AI look at every slide, so the people in the room can ask about its charts and
 * pictures too. Slides it can't get to keep the text that was in the file.
 */
export async function studyDeck(deck: Deck, onProgress: Progress, signal: AbortSignal): Promise<Deck> {
  const slides = deck.slides.map((s, i) => ({ ...s, title: s.title || `Slide ${i + 1}` }));
  for (let from = 0; from < slides.length; from += AT_ONCE) {
    const batch = slides.slice(from, from + AT_ONCE);
    const body = { slides: await Promise.all(batch.map(async ({ text, image }, i) => ({ number: from + i + 1, text, image: await forReading(image) }))) };
    signal.throwIfAborted();
    try {
      const read = (await (await postJson("/api/arena/slides", body, { quiet: true })).json()) as { slides: { number: number; title: string; text: string }[] };
      for (const { number, title, text } of read.slides) {
        const slide = slides[number - 1];
        if (slide && text) Object.assign(slide, { text, title: title || slide.title });
      }
    } catch { /* The file's own text stands in. */ }
    signal.throwIfAborted();
    onProgress(Math.min(from + AT_ONCE, slides.length), slides.length);
  }
  return { ...deck, slides };
}
