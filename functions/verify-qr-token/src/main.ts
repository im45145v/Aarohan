/**
 * Verify QR token and return participant details (admin/POC only).
 * POST { token: string }
 * Auth via x-appwrite-user-id (same pattern as approve-registration).
 *
 * Deploy as Function ID "verify-qr-token", execute access "users",
 * env: APPWRITE_API_KEY, QR_TOKEN_SECRET.
 */
import { Query, TablesDB, Teams, Users } from "node-appwrite";
import { createHmac } from "crypto";
import { ADMINS_TEAM_ID, COLLEGES, pocTeamId } from "../../../src/data/colleges";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";
import { fnEnv } from "../../_shared/types";

interface TokenPayload {
  rid: string;
  exp: number;
}

function verifyToken(token: string, secret: string): TokenPayload | null {
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;

    const expected = createHmac("sha256", secret).update(payload).digest("base64url");
    if (signature !== expected) return null;

    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!decoded.rid || !decoded.exp) return null;
    if (Date.now() > decoded.exp) return null;

    return decoded as TokenPayload;
  } catch {
    return null;
  }
}

async function isStaff(client: ReturnType<typeof functionClient>, userId: string): Promise<boolean> {
  const teams = new Teams(client);
  try {
    const adminMembers = await teams.listMemberships({
      teamId: ADMINS_TEAM_ID,
      queries: [Query.equal("userId", userId), Query.limit(1)],
    });
    if (adminMembers.memberships.some((m) => m.confirm)) return true;
  } catch {
    /* not admin */
  }

  for (const college of COLLEGES) {
    try {
      const members = await teams.listMemberships({
        teamId: pocTeamId(college.slug),
        queries: [Query.equal("userId", userId), Query.limit(1)],
      });
      if (members.memberships.some((m) => m.confirm)) return true;
    } catch {
      /* skip */
    }
  }
  return false;
}

async function main({ req, res, error: logError }: FnContext) {
  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed" }, 405);
  }

  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) {
    return res.json({ valid: false, error: "Authentication required" }, 401);
  }

  let body: { token?: string };
  try {
    body = typeof req.bodyJson === "object" && req.bodyJson !== null ? (req.bodyJson as typeof body) : {};
  } catch {
    return res.json({ valid: false, error: "Invalid JSON" }, 400);
  }

  const { token } = body;
  if (!token || typeof token !== "string") {
    return res.json({ valid: false, error: "Missing token" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);
  const users = new Users(client);

  try {
    if (!(await isStaff(client, userId))) {
      return res.json({ valid: false, error: "Staff access required" }, 403);
    }

    const secret = fnEnv("QR_TOKEN_SECRET");
    const payload = verifyToken(token, secret);

    if (!payload) {
      return res.json({ valid: false, error: "Invalid or expired token" }, 400);
    }

    const registration = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: payload.rid,
    });

    let payment = null;
    try {
      const payments = await db.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        queries: [Query.equal("registrationId", payload.rid), Query.limit(1)],
      });
      payment = payments.rows[0] || null;
    } catch {
      /* no payment */
    }

    let userName = "Unknown";
    const storedName = typeof registration.name === "string" ? registration.name.trim() : "";
    if (storedName) {
      userName = storedName;
    } else {
      try {
        const user = await users.get({ userId: registration.userId as string });
        userName = user.name?.trim() || user.email || "Unknown";
      } catch {
        /* can't fetch user */
      }
    }

    const collegeId = String(registration.collegeId ?? "");
    const college =
      COLLEGES.find((c) => c.slug === collegeId) ||
      COLLEGES.find((c) => c.slug === String((registration as { collegeSlug?: string }).collegeSlug ?? ""));

    // collegeId on registrations is the colleges row $id; resolve slug when needed
    let collegeName = college?.name || collegeId;
    let collegeSlug = college?.slug || collegeId;
    try {
      const collegeRow = await db.getRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.colleges,
        rowId: collegeId,
      });
      collegeSlug = String(collegeRow.slug ?? collegeSlug);
      collegeName = String(collegeRow.name ?? collegeName);
    } catch {
      /* keep fallbacks */
    }

    return res.json({
      valid: true,
      registration: {
        id: registration.$id,
        userId: registration.userId,
        name: userName,
        college: collegeName,
        collegeSlug,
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

export default main;
