import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const inquiries = sqliteTable("inquiries", {
  id: text("id").primaryKey(),
  received: integer("received").notNull(),
  email: text("email").notNull(),
  brief: text("brief").notNull(),
});
