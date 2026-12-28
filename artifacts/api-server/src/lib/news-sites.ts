/**
 * Which sites the news is looked for on. A broad question such as "what happened in Asia
 * today" brings up round-ups that copy each other, so it only goes to newsrooms. Anything
 * narrower goes to the whole web, small local papers included, without the worst of those.
 */
import { above, type Place } from "@workspace/world-desks";
import type { Desk } from "./news";

/** The search takes 20 sites at most. */
const MOST = 20;

const EVERYWHERE = ["reuters.com", "apnews.com", "bbc.com", "aljazeera.com", "theguardian.com", "france24.com", "dw.com"];

const NEWSROOMS: Record<string, string[]> = {
  world: ["cnn.com", "nytimes.com", "washingtonpost.com", "npr.org", "bbc.co.uk", "bloomberg.com", "cnbc.com", "ft.com", "abc.net.au", "scmp.com", "japantimes.co.jp", "thehindu.com", "news.un.org"],
  africa: ["africanews.com", "allafrica.com", "premiumtimesng.com", "punchng.com", "nation.africa", "theeastafrican.co.ke", "dailymaverick.co.za", "news24.com", "businessday.ng", "myjoyonline.com", "ahram.org.eg", "theafricareport.com", "rfi.fr"],
  asia: ["scmp.com", "japantimes.co.jp", "asia.nikkei.com", "channelnewsasia.com", "straitstimes.com", "thehindu.com", "indianexpress.com", "dawn.com", "koreaherald.com", "arabnews.com", "timesofisrael.com", "bangkokpost.com", "thejakartapost.com"],
  europe: ["euronews.com", "politico.eu", "bbc.co.uk", "ft.com", "lemonde.fr", "english.elpais.com", "ansa.it", "kyivindependent.com", "thelocal.com", "irishtimes.com", "notesfrompoland.com", "balkaninsight.com", "swissinfo.ch"],
  "north-america": ["cnn.com", "nytimes.com", "washingtonpost.com", "npr.org", "cbc.ca", "globalnews.ca", "cbsnews.com", "nbcnews.com", "cnbc.com", "politico.com", "mexiconewsdaily.com", "jamaicaobserver.com", "ticotimes.net"],
  "south-america": ["mercopress.com", "batimes.com.ar", "riotimesonline.com", "english.elpais.com", "folha.uol.com.br", "agenciabrasil.ebc.com.br", "infobae.com", "eltiempo.com", "elcomercio.pe", "latercera.com", "caracaschronicles.com", "bnamericas.com", "americasquarterly.org"],
  oceania: ["abc.net.au", "smh.com.au", "news.com.au", "sbs.com.au", "rnz.co.nz", "nzherald.co.nz", "stuff.co.nz", "fijitimes.com.fj", "islandsbusiness.com", "postcourier.com.pg", "solomonstarnews.com", "samoaobserver.ws", "benarnews.org"],
};

/** Round-ups, copies and forums. */
const POOR = [
  "worldtensionmeter.com", "webfitnews.com", "sheets.works", "urgent.news", "citynewsservice.cn", "tldrdailynews.com", "marketshock.com", "newsboulevard.com", "okaynews.com", "mundifact.com",
  "perplexity.ai", "nairaland.com", "reddit.com", "facebook.com", "x.com", "tiktok.com", "instagram.com", "quora.com", "pinterest.com", "youtube.com",
].map((site) => `-${site}`);

const continentOf = (place: Place) => (place.kind === "region" ? above(place).at(-1)?.id : place.id) ?? "";

export function sitesFor({ place, topic, about }: Pick<Desk, "place" | "topic" | "about">): string[] {
  const broad = !topic && !about && place.kind !== "country" ? NEWSROOMS[continentOf(place)] : undefined;
  return broad ? [...EVERYWHERE, ...broad].slice(0, MOST) : POOR;
}

/** For one event, or a question about it. */
export const anySites = POOR;
