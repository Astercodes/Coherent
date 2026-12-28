import { COUNTRIES } from "./countries";

export type PlaceKind = "world" | "continent" | "region" | "country";

/** Somewhere that has its own news. */
export type Place = {
  id: string; name: string; kind: PlaceKind;
  /** The place it is part of. */
  within?: string;
  /** Longitude and latitude of its middle. */
  at: [number, number];
  /** How the globe's map knows a country. */
  numeric?: number;
};

const CONTINENTS: [id: string, name: string, at: [number, number]][] = [
  ["africa", "Africa", [18, 4]],
  ["asia", "Asia", [92, 32]],
  ["europe", "Europe", [16, 50]],
  ["north-america", "North America", [-98, 38]],
  ["south-america", "South America", [-60, -16]],
  ["oceania", "Oceania", [142, -22]],
  ["antarctica", "Antarctica", [0, -78]],
];

const REGIONS: [id: string, name: string, continent: string][] = [
  ["northern-africa", "Northern Africa", "africa"],
  ["western-africa", "Western Africa", "africa"],
  ["central-africa", "Central Africa", "africa"],
  ["eastern-africa", "Eastern Africa", "africa"],
  ["southern-africa", "Southern Africa", "africa"],
  ["middle-east", "Middle East", "asia"],
  ["caucasus", "Caucasus", "asia"],
  ["central-asia", "Central Asia", "asia"],
  ["southern-asia", "South Asia", "asia"],
  ["south-eastern-asia", "Southeast Asia", "asia"],
  ["eastern-asia", "East Asia", "asia"],
  ["northern-europe", "Northern Europe", "europe"],
  ["western-europe", "Western Europe", "europe"],
  ["eastern-europe", "Eastern Europe", "europe"],
  ["southern-europe", "Southern Europe", "europe"],
  ["northern-america", "US, Canada and Mexico", "north-america"],
  ["central-america", "Central America", "north-america"],
  ["caribbean", "Caribbean", "north-america"],
  ["australia-new-zealand", "Australia and New Zealand", "oceania"],
  ["melanesia", "Melanesia", "oceania"],
  ["micronesia", "Micronesia", "oceania"],
  ["polynesia", "Polynesia", "oceania"],
];

const countries: Place[] = [];
let within = "";
for (const line of COUNTRIES.trim().split("\n")) {
  if (line.startsWith("# ")) { within = line.slice(2); continue; }
  const [id, numeric, longitude, latitude, ...name] = line.split(" ");
  countries.push({ id, name: name.join(" "), kind: "country", within, at: [Number(longitude), Number(latitude)], ...(numeric !== "-" && { numeric: Number(numeric) }) });
}

/** The middle of a region, going by its countries. Those across the date line count as neighbours. */
function middle(region: string): [number, number] {
  const inside = countries.filter((c) => c.within === region);
  const first = inside[0].at[0];
  const near = inside.map(({ at }) => at[0] + 360 * Math.round((first - at[0]) / 360));
  const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  return [mean(near), mean(inside.map(({ at }) => at[1]))];
}

export const WORLD: Place = { id: "world", name: "The world", kind: "world", at: [10, 18] };

export const PLACES: Place[] = [
  WORLD,
  ...CONTINENTS.map(([id, name, at]): Place => ({ id, name, kind: "continent", within: "world", at })),
  ...REGIONS.map(([id, name, continent]): Place => ({ id, name, kind: "region", within: continent, at: middle(id) })),
  ...countries,
];

const byId = new Map(PLACES.map((p) => [p.id, p]));
export const findPlace = (id: unknown) => (typeof id === "string" ? byId.get(id) : undefined);

export const placesIn = (id: string) => PLACES.filter((p) => p.within === id);

/** The places a place is part of, the largest first: the world, Africa, Western Africa. */
export function above(place: Place): Place[] {
  const parent = findPlace(place.within);
  return parent ? [...above(parent), parent] : [];
}
