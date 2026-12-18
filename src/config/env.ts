/**
 * The one config module. Every URL, ID, address and key comes from env vars;
 * nothing environment-specific is hardcoded in app code. See `.env.example`.
 *
 * - `publicConfig` holds NEXT_PUBLIC_* values. Next.js inlines these at build
 *   time, so each one must be read with a literal `process.env.NEXT_PUBLIC_X`.
 * - `getServerConfig()` holds server-only values. It throws if called in the
 *   browser so a secret can never be bundled into client code by accident.
 */

function trimSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export const publicConfig = {
  siteUrl: trimSlash(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  appwrite: {
    endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "",
    projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "",
  },
  /** Per-person fee shown on public pages (INR). Payment flows read the authoritative amount from settings/payment. */
  feeInr: Number(process.env.NEXT_PUBLIC_FEE_INR ?? "942.82"),
  /**
   * Dev-only switches, ignored in production builds: fixtures replaces Appwrite
   * reads with sample data, mockAuth fakes sign-in so no email is ever sent.
   */
  dev: {
    fixtures: process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEV_FIXTURES === "1",
    mockAuth: process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_AUTH_MOCK === "1",
    mockSignedInAs:
      process.env.NODE_ENV !== "production" ? (process.env.NEXT_PUBLIC_AUTH_MOCK_SIGNED_IN_AS ?? "") : "",
    /** e.g. "timeline=public,medals=staff" (unlisted pages are hidden). Replaces the Appwrite row in dev. */
    visibility: process.env.NODE_ENV !== "production" ? (process.env.NEXT_PUBLIC_DEV_VISIBILITY ?? "") : "",
  },
  /** "1" turns on the fixed-code sign-in for the allowlisted review accounts (see functions/test-login). */
  testLogin: process.env.NEXT_PUBLIC_TEST_LOGIN === "1",
  razorpay: {
    /** Publishable key ID only. The secret never leaves Function env. */
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
  },
} as const;

export const isAppwriteConfigured = Boolean(
  publicConfig.appwrite.endpoint && publicConfig.appwrite.projectId,
);

export interface ServerConfig {
  appwriteApiKey: string;
  /**
   * The single committee address. Used as the SMTP sender, the reply-to and
   * the privacy contact. Switching mailboxes is a
   * one-line env change.
   */
  committeeEmail: string;
}

export function getServerConfig(): ServerConfig {
  if (typeof window !== "undefined") {
    throw new Error("getServerConfig() must only be called on the server.");
  }
  return {
    appwriteApiKey: process.env.APPWRITE_API_KEY ?? "",
    committeeEmail: process.env.COMMITTEE_EMAIL ?? "",
  };
}

/** The committee address, for server components such as the privacy notice. */
export function getCommitteeEmail(): string {
  return getServerConfig().committeeEmail;
}
