/**
 * set-visibility
 *
 * Admin-only. Saves the page-visibility levels (settings/visibility) AND syncs
 * the read permissions of events, venues and results, so Appwrite itself stops
 * serving data to people who may not see a page.
 *
 * Body: { venues, timeline, medals }, each hidden | staff | participants | public.
 * Caller: x-appwrite-user-id must be a member of team `admins`.
 *
 * Deploy as Function ID "set-visibility" (SET_VISIBILITY_FUNCTION_ID), runtime
 * Node, execute access "users", API key scopes: databases/tables/rows read+write,
 * teams.read.
 */
import { Teams, TablesDB } from "node-appwrite";
import { ADMINS_TEAM_ID } from "../../../src/data/colleges";
import { saveVisibilityRow, syncVisibilityPermissions } from "../../../src/lib/appwrite/visibility-sync";
import { PAGE_KEYS, isLevel, type Visibility } from "../../../src/lib/visibility";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const client = functionClient(req.headers["x-appwrite-key"]);
  try {
    const members = await new Teams(client).listMemberships({ teamId: ADMINS_TEAM_ID });
    if (!members.memberships.some((m) => m.userId === userId && m.confirm)) {
      return res.json({ ok: false, error: "forbidden" }, 403);
    }

    const body = (req.bodyJson ?? {}) as Record<string, unknown>;
    if (!PAGE_KEYS.every((k) => isLevel(body[k])))
      return res.json({ ok: false, error: "invalid_levels" }, 400);
    const levels = Object.fromEntries(PAGE_KEYS.map((k) => [k, body[k]])) as Visibility;

    const db = new TablesDB(client);
    await saveVisibilityRow(db, levels);
    const report = await syncVisibilityPermissions(db, levels);
    return res.json({ ok: true, levels, report });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
