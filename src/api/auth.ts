import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import * as schema from "./database/schema";

// better-auth instance factory — WeakMap cache so we only init once per D1 binding reference.
const cache = new WeakMap<object, ReturnType<typeof betterAuth>>();

export function makeAuth(db: object, secret: string, baseURL: string) {
  if (cache.has(db)) return cache.get(db)!;

  const auth = betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db as any, {
      provider: "sqlite",
      // Pass the schema so the adapter can resolve table names correctly.
      // better-auth expects singular table names (user, session, account, verification)
      // and our schema exports them with those exact names.
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
      // Columns in our schema use camelCase keys that Drizzle maps to snake_case SQL.
      // We keep usePlural false since our auth tables are singular (user, session…).
      usePlural: false,
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "teacher",
          required: false,
          input: true,
        },
      },
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60 * 60 * 24 * 7, // 7 days
      },
    },
    advanced: {
      useSecureCookies: false,
    },
  });

  cache.set(db, auth);
  return auth;
}

export type Auth = ReturnType<typeof makeAuth>;
