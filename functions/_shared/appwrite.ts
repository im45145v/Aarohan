import { Client } from "node-appwrite";
import { fnEnv } from "./types";

/**
 * Server client for Functions. Appwrite injects APPWRITE_FUNCTION_API_ENDPOINT
 * and APPWRITE_FUNCTION_PROJECT_ID; the key comes from the request header
 * (dynamic key) or the APPWRITE_API_KEY Function env var.
 */
export function functionClient(dynamicKey?: string): Client {
  return new Client()
    .setEndpoint(fnEnv("APPWRITE_FUNCTION_API_ENDPOINT"))
    .setProject(fnEnv("APPWRITE_FUNCTION_PROJECT_ID"))
    .setKey(dynamicKey ?? fnEnv("APPWRITE_API_KEY"));
}
