import mammoth from "mammoth";
// The package's index.js runs a self-test when it is bundled, so import the parser itself.
import pdfParse from "pdf-parse/lib/pdf-parse.js";

const MAX_CHARS = 80_000;

export const extensionOf = (name: string) => (name.split(".").pop() ?? "").toLowerCase();
export const isMedia = (ext: string) => /^(mp3|m4a|ogg|wav|aac|flac|mpeg|mpga|mp4|mov|avi|mkv|webm)$/.test(ext);

/** Text of a TXT, MD, PDF or DOCX file, or null when the type is not one of those. */
export async function extractText(name: string, data: Buffer): Promise<string | null> {
  switch (extensionOf(name)) {
    case "txt":
    case "md":
      return data.toString("utf-8").trim().slice(0, MAX_CHARS);
    case "pdf":
      return (await pdfParse(data)).text.replace(/\s{4,}/g, "\n\n").trim().slice(0, MAX_CHARS);
    case "docx":
      return (await mammoth.extractRawText({ buffer: data })).value.trim().slice(0, MAX_CHARS);
    default:
      return null;
  }
}
