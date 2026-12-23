import { customType, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => Buffer.from(value.buffer, value.byteOffset, value.byteLength),
});

/**
 * Uploaded files live in Postgres, split into chunks. The host's disk is not
 * persistent on serverless platforms, and request bodies there are capped at
 * a few megabytes, so the browser sends one chunk per request.
 */
export const uploadedFilesTable = pgTable("uploaded_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const uploadedFileChunksTable = pgTable(
  "uploaded_file_chunks",
  {
    fileId: uuid("file_id")
      .notNull()
      .references(() => uploadedFilesTable.id, { onDelete: "cascade" }),
    index: integer("index").notNull(),
    data: bytea("data").notNull(),
  },
  (t) => [primaryKey({ columns: [t.fileId, t.index] })],
);

export type UploadedFile = typeof uploadedFilesTable.$inferSelect;
