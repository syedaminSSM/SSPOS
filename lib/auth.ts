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

      const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL
        ?.trim()
        .toLowerCase();
      const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD;
      if (
        process.env.VERCEL === "1" &&
        (!initialAdminEmail || !initialAdminPassword)
      ) {
        throw APIError.from("INTERNAL_SERVER_ERROR", {
          code: "INITIAL_ADMIN_CONFIGURATION_MISSING",
          message:
            "Initial admin credentials are not configured for this deployment.",
        });
      }

      const signupEmail = context.body.email;
      const isInitialAdmin = Boolean(initialAdminEmail) &&
        initialAdminEmail &&
        typeof signupEmail === "string" &&
        signupEmail.trim().toLowerCase() === initialAdminEmail;
      if (isInitialAdmin) {
        if (
          !initialAdminPassword ||
          context.body.password !== initialAdminPassword
        ) {
          throw APIError.from("FORBIDDEN", {
            code: "INITIAL_ADMIN_SETUP_REQUIRED",
            message: "The initial administrator setup credentials are invalid.",
          });
        }
      }
      context.body.appRole = isInitialAdmin ? "admin" : "cashier";
    }),
  },
});