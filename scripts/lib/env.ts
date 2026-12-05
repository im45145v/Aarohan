/**
 * Shared bootstrap for the one-off admin scripts. Loads .env.local, refuses to
 * run in CI or on Netlify, and builds a server Appwrite client from the API key.
 */
import { config as loadEnv } from "dotenv";
import { Client } from "node-appwrite";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

export function assertNotCi(scriptName: string): void {
  if (process.env.CI || process.env.NETLIFY || process.env.BUILD_ID) {
    console.error(`${scriptName}: refusing to run in CI or a Netlify build.`);
    process.exit(1);
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value || value.startsWith("<")) {
    console.error(`Missing env var ${name}. Set it in .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}

export function adminClient(): Client {
  return new Client()
    .setEndpoint(requireEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
    .setProject(requireEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
    .setKey(requireEnv("APPWRITE_API_KEY"));
}

/** True for Appwrite "not found" errors. */
export function isNotFound(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: number }).code === 404;
}

/** True for Appwrite "already exists" errors. */
export function isConflict(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: number }).code === 409;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
