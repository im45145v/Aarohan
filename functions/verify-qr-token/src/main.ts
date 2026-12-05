/**
 * Verify QR token and return participant details (admin/POC only).
 * POST { token: string }
 * Returns: { valid: true, registration: {...}, payment: {...} } | { valid: false, error: string }
 */
import { Client, Permission, Query, Role, TablesDB, Users } from "node-appwrite";
import { createHmac } from "crypto";
import type { FnContext } from "../../_shared/types";
import { fnEnv } from "../../_shared/types";
import { COLLEGES, pocTeamId } from "../../../src/data/colleges";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";

interface TokenPayload {
  rid: string; // registration ID
  exp: number; // expiry timestamp
}

function verifyToken(token: string, secret: string): TokenPayload | null {
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;

    const expected = createHmac("sha256", secret).update(payload).digest("base64url");
    if (signature !== expected) return null;

    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!decoded.rid || !decoded.exp) return null;
    if (Date.now() > decoded.exp) return null; // expired

    return decoded as TokenPayload;
  } catch {
    return null;
  }
}

export default async function (ctx: FnContext) {
  const { req, res, log, error: logError } = ctx;

  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed" }, 405);
  }

  let body: { token?: string };
  try {
    body = typeof req.bodyJson === "object" && req.bodyJson !== null ? (req.bodyJson as typeof body) : {};
  } catch {
    return res.json({ error: "Invalid JSON" }, 400);
  }

  const { token } = body;
  if (!token || typeof token !== "string") {
    return res.json({ valid: false, error: "Missing token" }, 400);
  }

  const client = new Client()
    .setEndpoint(fnEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
    .setProject(fnEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
    .setKey(fnEnv("APPWRITE_API_KEY"));

  const db = new TablesDB(client);
  const users = new Users(client);

  // Verify the JWT from the request to check if the caller is admin or POC
  const jwt = req.headers["x-appwrite-jwt"] || "";
  if (!jwt) {
    return res.json({ valid: false, error: "Authentication required" }, 401);
  }

  // Create a client with the user's JWT to check their teams
  const userClient = new Client()
    .setEndpoint(fnEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
    .setProject(fnEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
    .setJWT(jwt);

  try {
    const account = await new (await import("node-appwrite")).Account(userClient).get();
    const teamsList = await new (await import("node-appwrite")).Teams(userClient).list();
    const teamIds = teamsList.teams.map((t) => t.$id);

    const isAdmin = teamIds.includes("admins");
    const isPOC = teamIds.some((id) => id.startsWith("poc-"));

    if (!isAdmin && !isPOC) {
      return res.json({ valid: false, error: "Staff access required" }, 403);
    }

    // Verify the token
    const secret = fnEnv("QR_TOKEN_SECRET");
    const payload = verifyToken(token, secret);

    if (!payload) {
      return res.json({ valid: false, error: "Invalid or expired token" }, 400);
    }

    // Fetch registration
    const registration = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: payload.rid,
    });

    // Fetch payment
    let payment = null;
    try {
      const payments = await db.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        queries: [Query.equal("registrationId", payload.rid), Query.limit(1)],
      });
      payment = payments.rows[0] || null;
    } catch {
      // No payment found, that's ok
    }

    // Fetch user details
    let userName = "Unknown";
    try {
      const user = await users.get({ userId: registration.userId as string });
      userName = user.name || user.email;
    } catch {
      // Can't fetch user
    }

    // Fetch college name
    const college = COLLEGES.find((c) => c.slug === registration.collegeId);

    return res.json({
      valid: true,
      registration: {
        id: registration.$id,
        userId: registration.userId,
        name: userName,
        college: college?.name || registration.collegeId,
        collegeSlug: registration.collegeId,
        sports: registration.sports,
        status: registration.status,
        checkedIn: registration.checkedIn || false,
        checkedInAt: registration.checkedInAt || null,
      },
      payment: payment
        ? {
            status: payment.status,
            mode: payment.mode,
            amount: payment.amount,
          }
        : null,
    });
  } catch (err) {
    logError(err);
    return res.json({ valid: false, error: "Failed to verify token" }, 500);
  }
}
