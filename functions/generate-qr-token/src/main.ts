/**
 * Generate a signed QR token for the authenticated user's registration.
 * GET with JWT authentication
 * Returns: { token: string } | { error: string }
 */
import { Client, Query, TablesDB } from "node-appwrite";
import { createHmac } from "crypto";
import type { FnContext } from "../../_shared/types";
import { fnEnv } from "../../_shared/types";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";

function generateToken(registrationId: string, secret: string): string {
  const payload = {
    rid: registrationId,
    exp: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year expiry
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payloadBase64).digest("base64url");

  return `${payloadBase64}.${signature}`;
}

async function main(ctx: FnContext) {
  const { req, res, error: logError } = ctx;

  if (req.method !== "GET") {
    return res.json({ error: "Method not allowed" }, 405);
  }

  const jwt = req.headers["x-appwrite-jwt"] || "";
  if (!jwt) {
    return res.json({ error: "Authentication required" }, 401);
  }

  // Create a client with the user's JWT
  const userClient = new Client()
    .setEndpoint(fnEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
    .setProject(fnEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
    .setJWT(jwt);

  try {
    const account = await new (await import("node-appwrite")).Account(userClient).get();

    // Find the user's registration using admin client
    const adminClient = new Client()
      .setEndpoint(fnEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
      .setProject(fnEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
      .setKey(fnEnv("APPWRITE_API_KEY"));

    const db = new TablesDB(adminClient);

    const registrations = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      queries: [Query.equal("userId", account.$id), Query.limit(1)],
    });

    if (registrations.rows.length === 0) {
      return res.json({ error: "No registration found" }, 404);
    }

    const registration = registrations.rows[0];

    if (registration.status !== "approved") {
      return res.json({ error: "Registration not approved" }, 403);
    }

    const secret = fnEnv("QR_TOKEN_SECRET");
    const token = generateToken(registration.$id, secret);

    return res.json({ token });
  } catch (err) {
    logError(err);
    return res.json({ error: "Failed to generate token" }, 500);
  }
}

export default main;
