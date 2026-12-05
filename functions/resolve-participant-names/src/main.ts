/**
 * resolve-participant-names
 *
 * Staff-only. Returns Appwrite account display names for the given user IDs.
 * Used by the POC/admin registration list so cards show a name, not an email.
 *
 * Deploy as Function ID "resolve-participant-names", runtime Node, execute
 * access "users", API key scopes: users.read, teams.read.
 */
import { Query, Teams, Users } from "node-appwrite";
import { ADMINS_TEAM_ID, COLLEGES, pocTeamId } from "../../../src/data/colleges";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

const MAX_IDS = 200;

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
      /* skip missing team */
    }
  }
  return false;
}

export default async function main({ req, res, error }: FnContext) {
  const callerId = req.headers["x-appwrite-user-id"];
  if (!callerId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const body = (req.bodyJson ?? {}) as { userIds?: unknown };
  if (!Array.isArray(body.userIds)) {
    return res.json({ ok: false, error: "missing_user_ids" }, 400);
  }

  const userIds = [
    ...new Set(
      body.userIds.filter((id): id is string => typeof id === "string" && id.length > 0).slice(0, MAX_IDS),
    ),
  ];

  const client = functionClient(req.headers["x-appwrite-key"]);
  try {
    if (!(await isStaff(client, callerId))) {
      return res.json({ ok: false, error: "forbidden" }, 403);
    }

    const users = new Users(client);
    const names: Record<string, string> = {};
    for (const id of userIds) {
      try {
        const account = await users.get({ userId: id });
        const name = typeof account.name === "string" ? account.name.trim() : "";
        if (name) names[id] = name;
      } catch {
        /* skip missing users */
      }
    }

    return res.json({ ok: true, names });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
