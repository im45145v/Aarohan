/**
 * Mark a participant as checked in (admin/POC only).
 * POST { registrationId: string }
 *
 * Requires registration status approved AND payment status verified.
 * There is no legacy "submitted" payment status in PAYMENT_STATUS; only
 * "verified" unlocks the gate. Fee waivers (overrideFeeWaived) stay unused
 * and do not bypass payment.
 *
 * Auth via x-appwrite-user-id (same pattern as approve-registration).
 * Deploy as Function ID "mark-check-in", execute access "users",
 * env: APPWRITE_API_KEY, QR_TOKEN_SECRET (unused here but kept with the suite).
 */
import { Query, TablesDB, Teams } from "node-appwrite";
import { ADMINS_TEAM_ID, COLLEGES, pocTeamId } from "../../../src/data/colleges";
import { canMarkCheckIn } from "../../../src/lib/check-in-gate";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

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

async function main({ req, res, log, error: logError }: FnContext) {
  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed" }, 405);
  }

  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) {
    return res.json({ success: false, error: "Authentication required" }, 401);
  }

  let body: { registrationId?: string };
  try {
    body = typeof req.bodyJson === "object" && req.bodyJson !== null ? (req.bodyJson as typeof body) : {};
  } catch {
    return res.json({ success: false, error: "Invalid JSON" }, 400);
  }

  const { registrationId } = body;
  if (!registrationId || typeof registrationId !== "string") {
    return res.json({ success: false, error: "Missing registrationId" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);

  try {
    if (!(await isStaff(client, userId))) {
      return res.json({ success: false, error: "Staff access required" }, 403);
    }

    const registration = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
    });

    if (registration.checkedIn) {
      return res.json({
        success: true,
        alreadyCheckedIn: true,
        checkedInAt: registration.checkedInAt,
        message: "Already checked in",
      });
    }

    if (registration.status !== "approved") {
      return res.json({ success: false, error: "Registration not approved" }, 400);
    }

    let paymentStatus: string | null = null;
    try {
      const payments = await db.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        queries: [Query.equal("registrationId", registrationId), Query.limit(1)],
      });
      paymentStatus = payments.rows[0] ? String(payments.rows[0].status) : null;
    } catch {
      paymentStatus = null;
    }

    if (
      !canMarkCheckIn({
        registrationStatus: String(registration.status),
        paymentStatus,
        checkedIn: Boolean(registration.checkedIn),
      })
    ) {
      return res.json(
        {
          success: false,
          error: "Payment not verified",
        },
        400,
      );
    }

    const now = new Date().toISOString();
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
      data: {
        checkedIn: true,
        checkedInAt: now,
        checkedInBy: userId,
      },
    });

    log(`Check-in: ${registrationId} by ${userId}`);

    return res.json({
      success: true,
      checkedInAt: now,
      checkedInBy: userId,
    });
  } catch (err) {
    logError(err);
    return res.json({ success: false, error: "Failed to mark check-in" }, 500);
  }
}

export default main;
