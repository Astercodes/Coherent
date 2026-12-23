import express, { Router } from "express";
import { db, uploadedFilesTable, uploadedFileChunksTable } from "@workspace/db";
import { CHUNK_BYTES, MAX_FILE_BYTES, deleteFile, fileUrl, findFile, readRange } from "../lib/files";

const router = Router();

// Upload in three steps: create the file, PUT each chunk, then hand the id to the
// feature that wants it.
router.post("/", async (req, res): Promise<void> => {
  const { name, size, mimeType } = req.body as { name?: unknown; size?: unknown; mimeType?: unknown };
  if (typeof name !== "string" || !name.trim() || typeof size !== "number" || !Number.isInteger(size) || size <= 0) {
    res.status(400).json({ error: "name and size are required" });
    return;
  }
  if (size > MAX_FILE_BYTES) {
    res.status(413).json({ error: `Files can be up to ${MAX_FILE_BYTES / 1024 / 1024} MB.` });
    return;
  }
  const [file] = await db
    .insert(uploadedFilesTable)
    .values({ name: name.trim().slice(0, 200), size, mimeType: typeof mimeType === "string" ? mimeType : "" })
    .returning();
  res.status(201).json({ id: file.id, url: fileUrl(file), chunkBytes: CHUNK_BYTES });
});

router.put("/:id/chunks/:index", express.raw({ type: () => true, limit: CHUNK_BYTES }), async (req, res): Promise<void> => {
  const file = await findFile(req.params.id);
  const index = Number(req.params.index);
  if (!file || !Number.isInteger(index) || index < 0) {
    res.status(404).json({ error: "Upload not found" });
    return;
  }
  const expected = Math.min(CHUNK_BYTES, file.size - index * CHUNK_BYTES);
  const data = req.body as Buffer;
  if (!Buffer.isBuffer(data) || data.length !== expected) {
    res.status(400).json({ error: "Chunk has the wrong size" });
    return;
  }
  await db.insert(uploadedFileChunksTable).values({ fileId: file.id, index, data }).onConflictDoNothing();
  res.status(204).end();
});

router.delete("/:id", async (req, res): Promise<void> => {
  const file = await findFile(req.params.id);
  if (file) await deleteFile(file.id);
  res.status(204).end();
});

router.get("/:id/:name", async (req, res): Promise<void> => {
  const file = await findFile(req.params.id);
  if (!file) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  // Uploads share the app's origin, so only types that cannot run script open inline.
  const inline = /^(application\/pdf|(audio|video)\/[\w.+-]+|image\/(png|jpeg|gif|webp))$/.test(file.mimeType);
  res.setHeader("Content-Type", inline ? file.mimeType : "application/octet-stream");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=86400");
  res.setHeader("Accept-Ranges", "bytes");
  if (!inline) res.attachment(file.name);

  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
  if (range) {
    const start = Number(range[1]);
    if (start >= file.size) {
      res.status(416).setHeader("Content-Range", `bytes */${file.size}`).end();
      return;
    }
    // Answering with less than was asked for is allowed; players then ask for the rest.
    const end = Math.min(range[2] ? Number(range[2]) : Infinity, start + CHUNK_BYTES - 1, file.size - 1);
    const data = await readRange(file, start, Math.max(start, end));
    res.status(206).setHeader("Content-Range", `bytes ${start}-${start + data.length - 1}/${file.size}`);
    res.end(data);
    return;
  }

  // Written piece by piece, because a streamed response has no size cap on Vercel.
  res.setHeader("Content-Length", file.size);
  for (let start = 0; start < file.size; start += CHUNK_BYTES) {
    res.write(await readRange(file, start, Math.min(start + CHUNK_BYTES, file.size) - 1));
  }
  res.end();
});

export default router;
