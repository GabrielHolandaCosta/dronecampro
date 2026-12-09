import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const photos = sqliteTable("photos", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  event: text("event").notNull(),
  eventDate: text("event_date"),
  location: text("location"),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  originalKey: text("original_key").notNull(),
  previewKey: text("preview_key").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const loginAttempts = sqliteTable("login_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});
