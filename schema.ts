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

import { index } from 'drizzle-orm/sqlite-core';
export const traffic=sqliteTable('traffic',{
  browser:text('browser'),network:text('network'),activity:text('activity'),
  seen:integer('seen'),booked:integer('booked').notNull().default(0),
  sid:text('sid').primaryKey(),started:integer('started').notNull(),
  source:text('source').notNull(),campaign:text('campaign').notNull(),entry:text('entry').notNull(),
  stage:integer('stage').notNull(),edited:integer('edited').notNull(),
  compared:integer('compared').notNull(),expanded:integer('expanded').notNull(),
  errors:integer('errors').notNull(),full:integer('full').notNull(),
  quick:integer('quick').notNull(),audit:integer('audit').notNull()
},t=>[index('traffic_started').on(t.started)])
