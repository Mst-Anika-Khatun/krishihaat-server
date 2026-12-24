import { Db } from "mongodb";
import { env } from "./env";

const dynamicImport = new Function(
  "specifier",
  "return import(specifier)"
) as <T = Record<string, unknown>>(specifier: string) => Promise<T>;

export interface BetterAuthLike {
  handler: (request: Request) => Promise<Response>;
  api: {
    getSession: (opts: { headers: Headers }) => Promise<{
      user?: { email?: string; id?: string; name?: string };
    } | null>;
    signUpEmail: (opts: {
      body: { name: string; email: string; password: string };
    }) => Promise<unknown>;
  };
}

let authInstance: BetterAuthLike | null = null;
let nodeModuleCache: {
  toNodeHandler: (auth: BetterAuthLike) => (req: unknown, res: unknown) => unknown;
  fromNodeHeaders: (headers: unknown) => Headers;
} | null = null;

export async function getBetterAuthNodeHelpers(): Promise<{
  toNodeHandler: (auth: BetterAuthLike) => (req: unknown, res: unknown) => unknown;
  fromNodeHeaders: (headers: unknown) => Headers;
}> {
  if (!nodeModuleCache) {
    nodeModuleCache = await dynamicImport("better-auth/node");
  }
  return nodeModuleCache!;
}

export async function initAuth(db: Db): Promise<BetterAuthLike> {
  if (authInstance) return authInstance;

  const [{ betterAuth }, { mongodbAdapter }] = await Promise.all([
    dynamicImport<{ betterAuth: (opts: Record<string, unknown>) => BetterAuthLike }>(
      "better-auth"
    ),
    dynamicImport<{ mongodbAdapter: (database: Db) => unknown }>(
      "better-auth/adapters/mongodb"
    ),
  ]);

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

  authInstance = betterAuth({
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
          before: async (user: Record<string, unknown>) => {
            const requestedRole = user.role;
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

  return authInstance;
}

export function getAuth(): BetterAuthLike {
  if (!authInstance) {
    throw new Error("Auth not initialized. Call initAuth(db) first.");
  }
  return authInstance;
}
