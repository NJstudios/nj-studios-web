import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const inquiries = sqliteTable("inquiries", {
  id: text("id").primaryKey(),
  received: integer("received").notNull(),
  email: text("email").notNull(),
  brief: text("brief").notNull(),
});

export const shares=sqliteTable('shares',{
  id:text('id').primaryKey(),payload:text('payload').notNull(),expires:integer('expires').notNull(),response:text('response').notNull()
})
export const events=sqliteTable('stripe_events',{
  id:text('id').primaryKey(),payload:text('payload').notNull(),received:integer('received').notNull(),session:text('session').notNull()
})

export const stripeHooks=sqliteTable("stripe_hooks",{mode:text("mode").primaryKey(),box:text("box").notNull()})
