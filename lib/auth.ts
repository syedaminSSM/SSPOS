import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";

import { db } from "@/db";
import { isAppRole } from "@/lib/roles";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
  }),

  trustedOrigins: (request) => {
    const requestOrigin = request?.headers.get("origin");
    if (!request || !requestOrigin) return [];

    const appOrigin = new URL(request.url).origin;
    return requestOrigin === appOrigin ? [appOrigin] : [];
  },

  user: {
    additionalFields: {
      appRole: {
        type: "string",
        required: true,
        defaultValue: "cashier",
        input: true,
      },
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (
        context.path === "/update-user" &&
        context.body.appRole !== undefined
      ) {
        throw APIError.from("FORBIDDEN", {
          code: "ROLE_CHANGE_NOT_ALLOWED",
          message: "Application roles can only be selected during registration.",
        });
      }

      if (context.path !== "/sign-up/email") {
        return;
      }

      const requestedRole = context.body.appRole;
      if (requestedRole !== undefined && !isAppRole(requestedRole)) {
        throw APIError.from("BAD_REQUEST", {
          code: "INVALID_ROLE",
          message: "Choose admin, cashier, or manager.",
        });
      }
    }),
  },
});