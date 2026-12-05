"use client";

/**
 * Browser Appwrite client (web SDK). Only public config is used here; the API
 * key never reaches the browser. Returns null until the project is configured.
 */
import { Account, Client, Functions, Storage, Teams, TablesDB } from "appwrite";
import { isAppwriteConfigured, publicConfig } from "@/config/env";

let client: Client | null = null;

export function getAppwrite() {
  if (!isAppwriteConfigured) return null;
  if (!client) {
    client = new Client()
      .setEndpoint(publicConfig.appwrite.endpoint)
      .setProject(publicConfig.appwrite.projectId);
  }
  return {
    client,
    account: new Account(client),
    tables: new TablesDB(client),
    storage: new Storage(client),
    teams: new Teams(client),
    functions: new Functions(client),
  };
}

/** Public URL of a college logo in the `college-logos` bucket (bucket read is public). */
export function collegeLogoUrl(fileId: string): string {
  const { endpoint, projectId } = publicConfig.appwrite;
  return `${endpoint}/storage/buckets/college-logos/files/${fileId}/view?project=${projectId}`;
}
