/**
 * create-registration
 *
 * Creates the signed-in user's own registration row. This has to run with the
 * API key because Appwrite only lets a client grant permissions to roles it
 * holds, and a participant is not in their college's POC team. The Function:
 * - takes the caller from x-appwrite-user-id (execute permission: users)
 * - validates the body with the same rules as the form (src/lib/registration.ts)
 * - forces status "pending" and sets consentAt on the server clock
 * - gives the row read for the participant, their college's POC team and
 *   admins, update for admins only (src/lib/appwrite/permissions.ts)
 * - relies on the unique index on userId so a second submit returns 409
 *
 * Deploy as Function ID "create-registration" (REGISTER_FUNCTION_ID), runtime
 * Node, execute access "users", env APPWRITE_API_KEY with databases.write.
 */
import { ID, Query, TablesDB } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { registrationPermissions } from "../../../src/lib/appwrite/permissions";
import { validateRegistrationInput } from "../../../src/lib/registration";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const parsed = validateRegistrationInput(req.bodyJson);
  if (!parsed.ok) return res.json({ ok: false, error: parsed.error }, 400);
  const input = parsed.value;

  const db = new TablesDB(functionClient(req.headers["x-appwrite-key"]));
  try {
    const existing = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      queries: [Query.equal("userId", userId), Query.limit(1)],
    });
    if (existing.rows.length > 0) return res.json({ ok: false, error: "already_registered" }, 409);

    const now = new Date().toISOString();
    const row = await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: ID.unique(),
      data: {
        userId,
        collegeId: input.collegeId,
        sports: input.sports,
        status: "pending",
        gender: input.gender,
        consentProcessing: input.consentProcessing,
        consentPublish: input.consentPublish,
        consentMarketing: input.consentMarketing,
        consentAt: now,
        consentVersion: input.consentVersion,
        createdAt: now,
        overrideLateEntry: false,
        overrideFeeWaived: false,
      },
      permissions: registrationPermissions(userId, input.collegeId),
    });
    return res.json({ ok: true, id: row.$id });
  } catch (e) {
    error(e);
    const code = (e as { code?: number }).code;
    if (code === 409) return res.json({ ok: false, error: "already_registered" }, 409);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
