import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { getEmailAdapter } from "../email";

const DEV_SECRET = "valora-dev-only-secret-replace-in-production-please";

const secret = process.env.BETTER_AUTH_SECRET ?? DEV_SECRET;

if (
  process.env.NODE_ENV === "production" &&
  secret === DEV_SECRET
) {
  console.warn(
    "[auth] BETTER_AUTH_SECRET no definido. Usando secreto de desarrollo. Las sesiones no son seguras en produccion. Define BETTER_AUTH_SECRET antes de desplegar.",
  );
}

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

const googleClientId = process.env.GOOGLE_CLIENT_ID ?? "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";

const emailAdapter = getEmailAdapter();

const VERIFY_CALLBACK_PATH = "/recuperar-contraseña?paso=verificado";
const RESET_CALLBACK_PATH = "/recuperar-contraseña?paso=reset";

export const auth = betterAuth({
  baseURL,
  secret,
  database: drizzleAdapter(getDb(), {
    provider: "sqlite",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    autoSignIn: true,
    sendResetPassword: async ({ user, url }) => {
      await emailAdapter.send({
        to: user.email,
        subject: "Restablece tu contraseña",
        html: `<p>Hola${user.name ? `, ${user.name}` : ""}.</p><p>Recibimos una solicitud para restablecer tu contraseña. Si no fuiste tu, ignora este mensaje.</p><p><a href="${url}">Restablecer contraseña</a></p>`,
        text: `Restablece tu contraseña aqui: ${url}`,
      });
    },
    resetPasswordTokenExpiresIn: 60 * 60,
  },
  emailVerification: {
    sendOnSignIn: false,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      await emailAdapter.send({
        to: user.email,
        subject: "Verifica tu email",
        html: `<p>Hola${user.name ? `, ${user.name}` : ""}.</p><p>Confirma tu email para activar tu cuenta.</p><p><a href="${url}">Verificar email</a></p>`,
        text: `Verifica tu email aqui: ${url}`,
      });
    },
  },
  socialProviders: googleClientId
    ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
    : undefined,
  user: {
    additionalFields: {
      firstName: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      lastName: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      firstAccess: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
      preferencesCompletedAt: {
        type: "date",
        required: false,
        input: false,
      },
      preferencesSkippedAt: {
        type: "date",
        required: false,
        input: false,
      },
      baseCountry: {
        type: "string",
        required: false,
        input: true,
      },
      baseCurrency: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  advanced: {
    cookies: {
      session_token: {
        attributes: {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export const AUTH_VERIFY_CALLBACK_PATH = VERIFY_CALLBACK_PATH;
export const AUTH_RESET_CALLBACK_PATH = RESET_CALLBACK_PATH;

export type Auth = typeof auth;
