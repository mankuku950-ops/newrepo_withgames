import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const guests = sqliteTable(
  "guests",
  {
    room: text("room").notNull(),
    token: text("token").notNull(),
    slot: integer("slot").notNull(),
    name: text("name").notNull(),
    pose: text("pose").notNull(),
    seen: integer("seen").notNull(),
    seq: integer("seq").notNull(),
    wave: integer("wave").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.room, t.token] }),
    uniqueIndex("room_slot").on(t.room, t.slot),
  ],
);
export const worlds = sqliteTable("worlds", {
  room: text("room").primaryKey(),
  state: text("state").notNull(),
  updated: integer("updated").notNull(),
});
