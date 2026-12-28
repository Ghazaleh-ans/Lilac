import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware } from "better-auth/api";
import * as z from "zod";
import { db } from "./db/index.ts";
import * as schema from "./db/schema.ts";

// Intl knows which names exist, but also takes some that the database refuses, such as +05:30 and europe/paris.
const isTimeZone = (name: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return new RegExp(schema.timeZoneName).test(name);
  } catch {
    return false;
  }
};

/** The tests use it with their own database. The app uses `auth`. */
export const createAuth = (database: Parameters<typeof drizzleAdapter>[0]) =>
  betterAuth({
    // One transaction, so a failed sign-up doesn't leave an account without a password that blocks the email.
    database: drizzleAdapter(database, { provider: "pg", schema, transaction: true }),
    // Anyone can send an address header, so it counts only when CLIENT_IP_HEADER names one that a proxy sets.
    // shortcut: without it, everyone shares the limit of 3 logins in 10 seconds, so set it when Lilac goes online.
    advanced: { ipAddress: { ipAddressHeaders: process.env.CLIENT_IP_HEADER ? [process.env.CLIENT_IP_HEADER] : [] } },
    // Other people's requests must never keep someone from logging out.
    rateLimit: { customRules: { "/sign-out": false } },
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    // A year with "Keep me logged in", counted again from each day they open the app.
    session: { expiresIn: 60 * 60 * 24 * 365 },
    hooks: {
      // Better Auth reports a logout as done even if the database kept the login. Deleting it here first shows the error.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-out") return;
        const token = await ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret);
        if (token) await ctx.context.internalAdapter.deleteSession(token);
      }),
    },
    user: {
      additionalFields: {
        dailyGoal: { type: "number", defaultValue: 20, validator: { input: z.literal([10, 20, 40]) } },
        timeZone: { type: "string", defaultValue: "UTC", validator: { input: z.string().refine(isTimeZone, "Unknown time zone") } },
      },
    },
  });

export const auth = createAuth(db);
