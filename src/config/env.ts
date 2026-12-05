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
   * the privacy contact for deletion requests. Switching mailboxes is a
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
