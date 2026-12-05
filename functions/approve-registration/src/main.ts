/**
 * approve-registration
 *
 * The only way a POC changes a registration's status. POCs have read, not
 * update, on registration rows. This Function uses the API key and:
 * - identifies the caller from the x-appwrite-user-id header
 * - loads the registration and its college slug
 * - allows the call only if the caller is in `poc-<slug>` or in `admins`
 * - writes only `status` (approved | rejected) and `approvedBy` (the caller's
 *   user ID). No other attributes may change here.
 *
 * Env (Function only): APPWRITE_API_KEY.
 */
import { TablesDB, Teams } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { ADMINS_TEAM_ID, collegeBySlug, pocTeamId } from "../../../src/data/colleges";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

type ApprovalStatus = "approved" | "rejected";

function isApprovalStatus(value: unknown): value is ApprovalStatus {
  return value === "approved" || value === "rejected";
}

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const body = (req.bodyJson ?? {}) as Record<string, unknown>;
  const { registrationId, status } = body;

  if (typeof registrationId !== "string" || !registrationId) {
    return res.json({ ok: false, error: "missing_registration_id" }, 400);
  }

  if (!isApprovalStatus(status)) {
    return res.json({ ok: false, error: "invalid_status", details: "status must be approved or rejected" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);
  const teams = new Teams(client);

  try {
    const registration = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
    });

    const collegeRow = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.colleges,
      rowId: registration.collegeId as string,
    });

    const college = collegeBySlug(collegeRow.slug as string);
    if (!college) {
      return res.json({ ok: false, error: "college_not_found" }, 404);
    }

    const pocTeam = pocTeamId(college.slug);
    let authorized = false;

    try {
      const adminMembers = await teams.listMemberships({ teamId: ADMINS_TEAM_ID });
      if (adminMembers.memberships.some((m) => m.userId === userId && m.confirm)) {
        authorized = true;
      }
    } catch {
      /* not in admins team */
    }

    if (!authorized) {
      try {
        const pocMembers = await teams.listMemberships({ teamId: pocTeam });
        if (pocMembers.memberships.some((m) => m.userId === userId && m.confirm)) {
          authorized = true;
        }
      } catch {
        /* not in POC team */
      }
    }

    if (!authorized) {
      return res.json({ ok: false, error: "forbidden", details: "not authorized for this college" }, 403);
    }

    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
      data: {
        status,
        approvedBy: userId,
      },
    });

    return res.json({ ok: true, registrationId, status });
  } catch (e) {
    error(e);
    const code = (e as { code?: number }).code;
    if (code === 404) return res.json({ ok: false, error: "registration_not_found" }, 404);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
