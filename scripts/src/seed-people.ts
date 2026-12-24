import { readFile, readdir } from "node:fs/promises";
import { eq, inArray, and } from "drizzle-orm";
import { communicatorContentTable, communicatorPatternsTable, communicatorProfilesTable, db } from "@workspace/db";
import { TECHNIQUES, type Technique, type TechniqueKey } from "./data/techniques";

const ROOMS: Record<string, string> = {
  pol: "politics", biz: "business", act: "activism", med: "media", tho: "thought_leader", fai: "faith",
  spo: "sports", ent: "entertainment", hea: "health", edu: "education", com: "community",
};

/** Where the people with a detailed profile belong. */
const COUNTRIES: Record<string, string[]> = {
  GB: ["winston-churchill", "margaret-thatcher", "david-attenborough"],
  US: ["barack-obama", "martin-luther-king-jr", "ronald-reagan", "steve-jobs", "elon-musk", "jeff-bezos", "warren-buffett", "sheryl-sandberg", "bryan-stevenson", "michelle-obama", "oprah-winfrey", "anderson-cooper", "simon-sinek", "brene-brown"],
  ZA: ["nelson-mandela", "desmond-tutu", "trevor-noah"], SG: ["lee-kuan-yew"], DE: ["angela-merkel"], IN: ["indra-nooyi", "satya-nadella"],
  PK: ["malala-yousafzai"], SE: ["greta-thunberg"], NG: ["chimamanda-ngozi-adichie"], CA: ["jordan-peterson", "malcolm-gladwell"], IL: ["yuval-noah-harari"],
};

export type Person = { country: string; name: string; slug: string; category: string; who: string; style: string; techniques: TechniqueKey[]; article?: string };

const FOLDER = new URL("./data/people/", import.meta.url);
const PLAIN: Record<string, string> = { ı: "i", ł: "l", Ł: "L", ø: "o", Ø: "O", đ: "d", Đ: "D", ð: "d", Ð: "D", þ: "th", Þ: "Th", ß: "ss", æ: "ae", Æ: "Ae", œ: "oe" };
const slugOf = (name: string) => name.replace(/[ıłŁøØđĐðÐþÞßæÆœ]/g, (c) => PLAIN[c]).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Reads the people files, and stops the build on a line that doesn't make sense. */
export async function readPeople(): Promise<Person[]> {
  const files = (await readdir(FOLDER)).filter((f) => f.endsWith(".txt")).sort();
  const people: Person[] = [];
  for (const file of files) {
    let country = "";
    for (const line of (await readFile(new URL(file, FOLDER), "utf8")).split("\n")) {
      if (!line.trim()) continue;
      if (line.startsWith("# ")) { country = line.slice(2).trim(); continue; }
      const [name, room, who, style, keys, article] = line.split("|");
      const techniques = (keys ?? "").split(",") as TechniqueKey[];
      if (!country || !ROOMS[room] || !who || !style || techniques.length < 2 || techniques.some((k) => !(k in TECHNIQUES))) throw new Error(`${file}: can't read "${line}"`);
      people.push({ country, name, slug: slugOf(name), category: ROOMS[room], who, style, techniques, article });
    }
  }
  const slugs = new Set<string>();
  for (const { slug } of people) { if (!slug || slugs.has(slug)) throw new Error(`Two people share the address "${slug}"`); slugs.add(slug); }
  return people;
}

const chunks = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** Adds the people who aren't there yet, so a database that is already in use gets them too. */
export async function seedPeople() {
  for (const [country, slugs] of Object.entries(COUNTRIES)) {
    await db.update(communicatorProfilesTable).set({ country }).where(and(inArray(communicatorProfilesTable.slug, slugs), eq(communicatorProfilesTable.country, "")));
  }

  const known = new Set((await db.select({ slug: communicatorProfilesTable.slug }).from(communicatorProfilesTable)).map((p) => p.slug));
  const people = (await readPeople()).filter((p) => !known.has(p.slug));

  await db.transaction(async (tx) => {
    for (const group of chunks(people, 200)) {
      const saved = await tx.insert(communicatorProfilesTable).values(group.map((p) => {
        const [first, second] = p.techniques.map((k): Technique => TECHNIQUES[k]);
        return {
          name: p.name, slug: p.slug, category: p.category, country: p.country, styleSummary: p.style,
          strengths: [first.strength, second.strength], signatureTraits: [...new Set([...first.tags, ...second.tags])].map((tag) => tag[0].toUpperCase() + tag.slice(1)),
          overviewText: `${p.who}. ${p.style}.`,
          toneProfile: { primary: first.tone, secondary: second.tone, arc: [...first.arc], formality: "semi-formal" as const, energy: first.energy },
          patternCount: 2, contentCount: p.article ? 1 : 0,
        };
      })).returning({ id: communicatorProfilesTable.id, slug: communicatorProfilesTable.slug });
      const idOf = new Map(saved.map((s) => [s.slug, s.id]));
      await tx.insert(communicatorPatternsTable).values(group.flatMap((p) => p.techniques.map((key) => {
        const { name, content, formula, explanation, examples, practicePrompt, tags }: Technique = TECHNIQUES[key];
        // The tag tells the app that the examples are practice lines, not quotes.
        return { profileId: idOf.get(p.slug)!, type: "pattern", name, content, formula, explanation, examples, practicePrompt, tags: [...tags, "practice-lines"] };
      })));
      const articles = group.flatMap((p) => p.article ? [{ profileId: idOf.get(p.slug)!, title: `${p.name} on Wikipedia`, sourceType: "article", url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.article.replace(/ /g, "_"))}`, description: "Their life and work, with sources to follow" }] : []);
      if (articles.length) await tx.insert(communicatorContentTable).values(articles);
    }
  });
  return `people: added ${people.length}`;
}
