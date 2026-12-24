import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { Db } from "mongodb";
import { env } from "./env";

function createBetterAuth(db: Db) {
  const trustedOrigins = Array.from(
    new Set([
      env.CLIENT_URL,
      env.SERVER_URL,
      "http://localhost:3000",
      "http://localhost:3001",
    ])
  );

  const socialProviders: Record<string, { clientId: string; clientSecret: string }> = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: mongodbAdapter(db),
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    socialProviders,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        district: {
          type: "string",
          required: false,
          defaultValue: "Dhaka",
          input: true,
        },
        address: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        farmName: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const requestedRole = (user as Record<string, unknown>).role;
            const safeRole =
              requestedRole === "operator" || requestedRole === "user"
                ? requestedRole
                : "user";

            return {
              data: {
                ...user,
                role: safeRole,
                isVerified: false,
              },
            };
          },
        },
      },
    },
    advanced: {
      defaultCookieAttributes: {
        sameSite: env.NODE_ENV === "production" ? "none" : "lax",
        secure: env.NODE_ENV === "production",
      },
    },
  });
}

type BetterAuthInstance = ReturnType<typeof createBetterAuth>;
let authInstance: BetterAuthInstance | null = null;

export function initAuth(db: Db): BetterAuthInstance {
  if (!authInstance) {
    authInstance = createBetterAuth(db);
  }
  return authInstance;
}

export function getAuth(): BetterAuthInstance {
  if (!authInstance) {
    throw new Error("Auth not initialized. Call initAuth(db) first.");
  }
  return authInstance;
}
