import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { eq } from "drizzle-orm";
import * as z from "zod";
import { db } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import { sendEmail } from "./email.ts";
import { texts } from "./texts/index.ts";
import { directionOf, languageOf, languages, type Language } from "./texts/languages.ts";

// Intl knows which names exist, but also takes some that the database refuses, such as +05:30 and europe/paris.
const isTimeZone = (name: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return new RegExp(schema.timeZoneName).test(name);
  } catch {
    return false;
  }
};

// In the person's language. Someone who never chose one gets the language of the device that asked for the email.
// Better Auth's type leaves out Lilac's own fields.
const writeEmail = (kind: "reset" | "confirm" | "delete", person: { id: string; language?: Language | null }, url: string, request?: Request) => {
  const language = person.language ?? languageOf(request?.headers ?? new Headers());
  const { subject, text } = texts[language].emails[kind];
  return [subject, text(url), directionOf(language)] as const;
};

/** The tests use it with their own database and mailbox. The app uses `auth`. */
export const createAuth = (database: Parameters<typeof drizzleAdapter>[0], send = sendEmail) => {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
  return betterAuth({
    // One transaction, so a failed sign-up doesn't leave an account without a password that blocks the email.
    database: drizzleAdapter(database, { provider: "pg", schema, transaction: true }),
    // Anyone can send an address header, so it counts only when CLIENT_IP_HEADER names one that a proxy sets.
    // shortcut: without it, everyone shares the limit of 3 logins in 10 seconds, so set it when Lilac goes online.
    advanced: {
      ipAddress: { ipAddressHeaders: process.env.CLIENT_IP_HEADER ? [process.env.CLIENT_IP_HEADER] : [] },
      // Answers without waiting for the email. Waiting would show which addresses have an account.
      backgroundTasks: { handler: () => {} },
    },
    // Other people's requests must never keep someone from logging out.
    // Deleting an account checks a password, so it gets the same limit as the login.
    rateLimit: { customRules: { "/sign-out": false, "/delete-user": { window: 10, max: 3 } } },
    // The emails leave out the name: anyone can sign up with someone else's address and write anything there.
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }, request) => {
        await send(user.email, ...writeEmail("reset", user, url, request));
      },
      // Only the owner of the mailbox gets the link. The decks stay, because this can also be the person who signed up.
      onPasswordReset: async ({ user }) => {
        // The new password is already saved. If this fails, the reminder stays and can send a link to confirm.
        await database.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, user.id))
          .catch((error: unknown) => console.error("A new password was saved, but the email wasn't confirmed:", error));
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }, request) => {
        await send(user.email, ...writeEmail("confirm", user, url, request));
      },
    },
    // Without the keys, the pages hide their Google buttons.
    // Better Auth adds Google to an existing account only if that account's email is confirmed. Keep it that way:
    // otherwise someone could prepare an account with another person's address and wait for them to use Google.
    socialProviders: clientId && clientSecret ? { google: { clientId, clientSecret } } : {},
    // Log in says what went wrong at Google.
    onAPIError: { errorURL: "/login" },
    // A year with "Keep me logged in", counted again from each day they open the app.
    session: { expiresIn: 60 * 60 * 24 * 365 },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // Better Auth emails the link even with the right password. With a token as well, it checks the password and then deletes straight away.
        if (ctx.path === "/delete-user" && ctx.body?.password) {
          const login = await getSessionFromCtx(ctx);
          if (!login) return;
          const token = randomUUID();
          await ctx.context.internalAdapter.createVerificationValue({ identifier: `delete-account-${token}`, value: login.user.id, expiresAt: new Date(Date.now() + 60_000) });
          return { context: { body: { token } } };
        }
        // Better Auth reports a logout as done even if the database kept the login. Deleting it here first shows the error.
        if (ctx.path !== "/sign-out") return;
        const token = await ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret);
        if (token) await ctx.context.internalAdapter.deleteSession(token);
      }),
    },
    user: {
      deleteUser: {
        enabled: true,
        deleteTokenExpiresIn: 60 * 60,
        // For someone without a password. Opening the link deletes nothing yet: Profile asks first.
        sendDeleteAccountVerification: async ({ user, url, token }, request) => {
          await send(user.email, ...writeEmail("delete", user, new URL(`/profile?delete=${token}`, url).href, request));
        },
        // Everything else goes with the user. The open links have no foreign key, only the person's id as their value.
        beforeDelete: async ({ id }) => {
          await database.delete(schema.verification).where(eq(schema.verification.value, id));
        },
      },
      additionalFields: {
        dailyGoal: { type: "number", defaultValue: 20, validator: { input: z.literal([10, 20, 40]) } },
        timeZone: { type: "string", defaultValue: "UTC", validator: { input: z.string().refine(isTimeZone, "Unknown time zone") } },
        // Only chooseLanguage() changes it.
        language: { type: [...languages], required: false, input: false },
      },
    },
  });
};

export const auth = createAuth(db);
