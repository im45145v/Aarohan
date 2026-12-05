/**
 * Generate a signed QR token for the authenticated user's registration.
 * POST (body ignored). Auth via x-appwrite-user-id from an authenticated execution.
 * Returns: { token: string } | { error: string }
 *
 * Deploy as Function ID "generate-qr-token", execute access "users",
 * env: APPWRITE_API_KEY, QR_TOKEN_SECRET.
 */
import { Query, TablesDB } from "node-appwrite";
import { createHmac } from "crypto";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";
import { fnEnv } from "../../_shared/types";

function generateToken(registrationId: string, secret: string): string {
  const payload = {
    rid: registrationId,
    exp: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year expiry
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payloadBase64).digest("base64url");

  return `${payloadBase64}.${signature}`;
}

async function main({ req, res, error: logError }: FnContext) {
  if (req.method !== "POST" && req.method !== "GET") {
    return res.json({ error: "Method not allowed" }, 405);
  }

  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) {
    return res.json({ error: "Authentication required" }, 401);
  }

  try {
    const client = functionClient(req.headers["x-appwrite-key"]);
    const db = new TablesDB(client);

    const registrations = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      queries: [Query.equal("userId", userId), Query.limit(1)],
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
