// Lilac's schema. The rules it follows are in docs/rules/lilac-rules.md.
//
// Worked out by the server code, not stored:
//   XP              5 * sum(study_days.cards_rated); the level follows from it
//   new card        last_reviewed_on is null
//   day after Hard  stage = 'hard' and last_reviewed_on is not null
//   done today      a deck's cards with last_reviewed_on = today
// "Today" is always the date in user.time_zone.
import { sql } from "drizzle-orm";
import {
  bigint, boolean, check, date, index, integer, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { languages } from "../texts/languages.ts";

// Login tables, as Better Auth 1.7 generates them. Only dailyGoal, timeZone
// and language are Lilac's own: list them under user.additionalFields in the Better Auth config,
// with these property names and not the column names.

/** How a time zone's name looks. auth.ts checks it too, so a wrong one is refused before it gets here. */
export const timeZoneName = "^(UTC|[A-Z][A-Za-z_]*/[A-Za-z_/-]+|Etc/GMT([+-][1-9]|[+-]1[0-2]|-1[34]))$";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  dailyGoal: smallint("daily_goal").default(20).notNull(),
  timeZone: text("time_zone").default("UTC").notNull(),
  // Null until they choose one. Lilac then follows the device.
  language: text("language", { enum: languages }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, () => [
  check("user_daily_goal_check", sql`daily_goal in (10, 20, 40)`),
  check("user_language_check", sql`language in (${sql.raw(languages.map((language) => `'${language}'`).join(", "))})`),
  // timezone() raises an error for unknown names, but takes offsets like +05:30, which JavaScript reads the other way round.
  check("user_time_zone_check", sql`time_zone ~ '${sql.raw(timeZoneName)}' and timezone(time_zone, timestamptz 'epoch') is not null`),
]);

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").$onUpdate(() => new Date()).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (t) => [index("session_userId_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").$onUpdate(() => new Date()).notNull(),
}, (t) => [index("account_userId_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

// Lilac's own tables.

// Any character that JavaScript's trim() keeps. What \S matches depends on the
// database's locale, and it can match a no-break space.
const visible = sql.raw("[^\\t-\\r \\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]");

// In study order, so ordering by stage puts Hard first.
export const stage = pgEnum("stage", ["hard", "tricky", "good", "easy"]);

export const decks = pgTable("decks", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color", { enum: ["purple", "berry", "plum", "indigo", "cherry", "violet"] }).notNull(),
  wordsADay: smallint("words_a_day").default(25).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("decks_user_id_idx").on(t.userId),
  check("decks_name_check", sql`name ~ '${visible}' and length(name) <= 60`),
  check("decks_color_check", sql`color in ('purple', 'berry', 'plum', 'indigo', 'cherry', 'violet')`),
  check("decks_words_a_day_check", sql`words_a_day between 1 and 200`),
]);

export const cards = pgTable("cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  deckId: uuid("deck_id").notNull().references(() => decks.id, { onDelete: "cascade" }),
  front: text("front").notNull(),
  back: text("back").notNull(),
  example: text("example"),
  stage: stage("stage").default("hard").notNull(),
  // The last interval. After a Hard, the shorter interval.
  intervalDays: smallint("interval_days").default(0).notNull(),
  lastReviewedOn: date("last_reviewed_on"),
  // Null for a new card. A Hard card always comes back the next day.
  dueOn: date("due_on").generatedAlwaysAs(
    sql`last_reviewed_on + case when stage = 'hard' then 1 else interval_days end`,
  ),
  // New cards come in this order. created_at is the same for a whole import.
  addedOrder: bigint("added_order", { mode: "number" }).generatedByDefaultAsIdentity().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  // The Arabic ي and ك count as the Persian ی and ک, which look almost the same. csv.ts does it too.
  uniqueIndex("cards_deck_id_front_unique").on(t.deckId, sql`translate(front, 'يك', 'یک')`),
  // No spaces around it and only composed letters (NFC), so they can't hide a duplicate.
  // The length keeps it within the unique index's limit.
  check("cards_front_check", sql`front ~ '^${visible}(.*${visible})?$' and front is nfc normalized and length(front) <= 500`),
  check("cards_back_check", sql`back ~ '${visible}'`),
  check("cards_schedule_check", sql`case when last_reviewed_on is null
    then stage = 'hard' and interval_days = 0
    else interval_days between 1 and 180 end`),
]);

// One row for each day with at least one rating. It doesn't point to decks or
// cards, so XP, streak and lucky flowers stay when those are deleted.
export const studyDays = pgTable("study_days", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  cardsRated: integer("cards_rated").notNull(),
  // That day's goal, which is lower than the user's when there are fewer cards.
  goal: smallint("goal").notNull(),
  luckyFlowers: smallint("lucky_flowers").default(0).notNull(),
  // Stored because days without any cards don't end a streak, and those have no row.
  streak: integer("streak").notNull(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.day] }),
  check("study_days_cards_rated_check", sql`cards_rated > 0`),
  check("study_days_goal_check", sql`goal between 1 and 40`),
  check("study_days_lucky_flowers_check", sql`lucky_flowers >= 0`),
  check("study_days_streak_check", sql`streak > 0`),
]);
