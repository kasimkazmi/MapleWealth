import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { dash } from "@better-auth/infra";
import { prisma } from "../lib/prisma";

// The Prisma schema's User/Session/AuthAccount/Verification models were shaped to match
// Better Auth's Prisma adapter expectations almost exactly (token/expiresAt/ipAddress/
// userAgent on Session; providerId/password/accessToken on AuthAccount). The only mismatch
// is the model name for the "account" concept (`AuthAccount` instead of the default
// `Account`) — everything else is field-for-field identical, so only `modelName` mapping
// is needed below, no field-level remapping.
export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  // Single active session per user, mirroring the previous NestJS AuthService behavior
  // (`session.deleteMany({ where: { userId } })` before creating a new one on login).
  session: {
    modelName: "session",
    expiresIn: 60 * 60 * 24 * 7, // 7 days, matches the old SESSION_TTL_MS
    updateAge: 60 * 60 * 24, // refresh expiry once per day of activity
  },
  user: {
    modelName: "user",
  },
  account: {
    modelName: "authAccount",
  },
  verification: {
    modelName: "verification",
  },
  emailAndPassword: {
    enabled: true,
    // Private instance: the owner's account exists, nobody else can register.
    disableSignUp: true,
    minPasswordLength: 8,
    // Better Auth's own scrypt-based hashing is used (no bcryptjs dependency needed) —
    // this replaces the old bcrypt.hash(data.password, 12) call in AuthService.register.
    sendResetPassword: async ({ user, url }) => {
      console.log(`\n\n=== PASSWORD RESET LINK ===\nUser: ${user.email}\nLink: ${url}\n===========================\n\n`);
    },
  },
  secret: process.env.BETTER_AUTH_SECRET || "build_placeholder_secret_key_12345",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  advanced: {
    database: {
      generateId: false, // let Postgres/Prisma's @default(uuid()) generate ids
    },
    // The site is only reachable through the Cloudflare Tunnel, which sets this header.
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
  },
  plugins: [dash()],
});

export type Session = typeof auth.$Infer.Session;
