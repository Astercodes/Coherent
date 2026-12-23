import { apiFetch, fail, postJson } from "./api";

export type UploadedFile = { id: string; url: string; name: string };

const MAX_BYTES = 25 * 1024 * 1024;

/**
 * Sends a file to the server in pieces, because Vercel rejects request bodies over
 * 4.5 MB. Hand the returned id to the feature that needs the file.
 */
export async function uploadFile(
  file: File,
  { onProgress, quiet }: { onProgress?: (percent: number) => void; quiet?: boolean } = {},
): Promise<UploadedFile> {
  if (file.size === 0) fail("That file is empty.", 400, quiet);
  if (file.size > MAX_BYTES) fail("Files can be up to 25 MB.", 413, quiet);

  const response = await postJson("/api/files", { name: file.name, size: file.size, mimeType: file.type }, { quiet });
  const { id, url, chunkBytes } = (await response.json()) as { id: string; url: string; chunkBytes: number };

  for (let index = 0; index * chunkBytes < file.size; index++) {
    const start = index * chunkBytes;
    await apiFetch(`/api/files/${id}/chunks/${index}`, {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body: file.slice(start, start + chunkBytes),
      quiet,
    });
    onProgress?.(Math.round((Math.min(file.size, start + chunkBytes) / file.size) * 100));
  }
  return { id, url, name: file.name };
}
