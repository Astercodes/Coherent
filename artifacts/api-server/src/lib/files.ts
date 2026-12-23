import { asc, and, eq, gte, lte } from "drizzle-orm";
import {
  db,
  communicatorContentTable,
  libraryResourcesTable,
  observatorySessionsTable,
  uploadedFilesTable,
  uploadedFileChunksTable,
  type UploadedFile,
} from "@workspace/db";

/** Must stay under Vercel's 4.5 MB request and response limit. */
export const CHUNK_BYTES = 3 * 1024 * 1024;
/** Also the transcription API's limit for one file. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function fileUrl(file: Pick<UploadedFile, "id" | "name">): string {
  // The name is part of the URL because the viewers choose a player from its extension.
  return `/api/files/${file.id}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
}

export function fileIdFromUrl(url: string | null | undefined): string | null {
  const id = url?.match(/^\/api\/files\/([^/]+)\//)?.[1];
  return id && UUID.test(id) ? id : null;
}

export async function findFile(id: unknown): Promise<UploadedFile | null> {
  if (typeof id !== "string" || !UUID.test(id)) return null;
  const [file] = await db.select().from(uploadedFilesTable).where(eq(uploadedFilesTable.id, id)).limit(1);
  return file ?? null;
}

/** Bytes `start` to `end`, both inclusive. */
export async function readRange(file: UploadedFile, start: number, end: number): Promise<Buffer> {
  const first = Math.floor(start / CHUNK_BYTES);
  const last = Math.floor(end / CHUNK_BYTES);
  const chunks = await db
    .select({ data: uploadedFileChunksTable.data })
    .from(uploadedFileChunksTable)
    .where(
      and(
        eq(uploadedFileChunksTable.fileId, file.id),
        gte(uploadedFileChunksTable.index, first),
        lte(uploadedFileChunksTable.index, last),
      ),
    )
    .orderBy(asc(uploadedFileChunksTable.index));
  const offset = first * CHUNK_BYTES;
  return Buffer.concat(chunks.map((c) => c.data)).subarray(start - offset, end - offset + 1);
}

/** The whole file, or null when an upload never finished. */
export async function readFile(file: UploadedFile): Promise<Buffer | null> {
  const data = await readRange(file, 0, file.size - 1);
  return data.length === file.size ? data : null;
}

export async function deleteFile(id: string): Promise<void> {
  await db.delete(uploadedFilesTable).where(eq(uploadedFilesTable.id, id));
}

/** Deletes the file behind a URL once no resource, study session or model content points at it. */
export async function deleteFileIfUnused(url: string | null | undefined): Promise<void> {
  const id = fileIdFromUrl(url);
  if (!url || !id) return;
  const [resources, sessions, content] = await Promise.all([
    db.$count(libraryResourcesTable, eq(libraryResourcesTable.fileUrl, url)),
    db.$count(observatorySessionsTable, eq(observatorySessionsTable.sourceUrl, url)),
    db.$count(communicatorContentTable, eq(communicatorContentTable.url, url)),
  ]);
  if (resources + sessions + content === 0) await deleteFile(id);
}
