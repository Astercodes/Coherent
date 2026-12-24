import { asc } from "drizzle-orm";
import { db, vaultCollectionItemsTable, vaultCollectionsTable, vaultItemsTable } from "@workspace/db";
import { SHELF_COLORS, collections } from "./data/collections";

/** The collections people reach for most, filled from the starter patterns. Runs after the profiles, which bring those. */
export async function seedCollections() {
  if ((await db.$count(vaultCollectionsTable)) > 0) return "collections: already filled";
  const items = await db.select({ id: vaultItemsTable.id, name: vaultItemsTable.name, tags: vaultItemsTable.secondaryTags }).from(vaultItemsTable).orderBy(asc(vaultItemsTable.id));

  const saved = await db.insert(vaultCollectionsTable)
    .values(collections.map(({ name, description, emoji, shelf }) => ({ name, description, emoji, shelf, color: SHELF_COLORS[shelf] })))
    .returning({ id: vaultCollectionsTable.id, name: vaultCollectionsTable.name });

  const rows = collections.flatMap(({ name, tags, items: named = [] }) => {
    const collectionId = saved.find((c) => c.name === name)!.id;
    const fit = (item: (typeof items)[number]) => (named.includes(item.name) ? 100 - named.indexOf(item.name) : tags.filter((t) => item.tags.includes(t)).length);
    return items.filter((i) => fit(i) > 0).sort((a, b) => fit(b) - fit(a)).map((i, sortOrder) => ({ collectionId, vaultItemId: i.id, sortOrder }));
  });
  if (rows.length) await db.insert(vaultCollectionItemsTable).values(rows);
  return `collections: added ${saved.length}`;
}
