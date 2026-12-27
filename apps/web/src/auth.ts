import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import * as z from "zod";
import { db } from "./db/index.ts";
import * as schema from "./db/schema.ts";

// Intl also takes offsets like +05:30 and names like EST, which the database refuses.
const isTimeZone = (name: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return name === "UTC" || name.includes("/");
  } catch {
    return false;
  }
};

/** The tests use it with their own database. The app uses `auth`. */
export const createAuth = (database: Parameters<typeof drizzleAdapter>[0]) =>
  betterAuth({
    database: drizzleAdapter(database, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    // A year with "Keep me logged in", counted again from each day they open the app.
    session: { expiresIn: 60 * 60 * 24 * 365 },
    user: {
      additionalFields: {
        dailyGoal: { type: "number", defaultValue: 20, validator: { input: z.literal([10, 20, 40]) } },
        timeZone: { type: "string", defaultValue: "UTC", validator: { input: z.string().refine(isTimeZone, "Unknown time zone") } },
      },
    },
  });

export const auth = createAuth(db);
