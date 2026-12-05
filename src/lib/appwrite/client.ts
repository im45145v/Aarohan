"use client";

/**
 * Browser Appwrite client (web SDK). Only public config is used here; the API
 * key never reaches the browser. Returns null until the project is configured.
 */
import { Account, Client, Storage, TablesDB } from "appwrite";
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
  };
}
