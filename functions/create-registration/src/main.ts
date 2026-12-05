/**
 * create-registration
 *
 * Creates the signed-in user's own registration row. This has to run with the
 * API key because Appwrite only lets a client grant permissions to roles it
 * holds, and a participant is not in their college's POC team. The Function:
 * - takes the caller from x-appwrite-user-id (execute permission: users)
 * - validates the body with the same rules as the form (src/lib/registration.ts):
 *   required fields, phone format, a non-empty sports list, every sport allowed
 *   for the gender, a valid college
 * - requires the submitted email to match the signed-in user's account email
 * - forces status "pending" and sets createdAt on the server clock
 * - gives the row read for the participant, their college's POC team and
 *   admins, update for admins only (src/lib/appwrite/permissions.ts)
 * - saves the validated name on the user account
 * - updates the row when it is still pending or rejected (a rejection goes
 *   back to pending). An approved registration returns 409.
 *
 * Deploy as Function ID "create-registration" (REGISTER_FUNCTION_ID), runtime
 * Node, execute access "users", env APPWRITE_API_KEY with databases/tables rows
 * write and users read+write.
 */
import { ID, Query, TablesDB, Users } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { registrationPermissions } from "../../../src/lib/appwrite/permissions";
import { canUpdateRegistration, validateRegistrationInput } from "../../../src/lib/registration";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const parsed = validateRegistrationInput(req.bodyJson);
  if (!parsed.ok) return res.json({ ok: false, error: parsed.error, field: parsed.field }, 400);
  const input = parsed.value;

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);
  const users = new Users(client);
  try {
    const account = await users.get({ userId });
    if (!account.email || account.email.toLowerCase() !== input.email) {
      return res.json({ ok: false, error: "email_mismatch", field: "email" }, 400);
    }

    const existing = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      queries: [Query.equal("userId", userId), Query.limit(1)],
    });
    if (existing.rows.length > 0) {
      const current = existing.rows[0];
      if (!canUpdateRegistration(current.status)) {
        return res.json({ ok: false, error: "registration_locked" }, 409);
      }
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.registrations,
        rowId: current.$id,
        data: {
          collegeId: input.collegeId,
          name: input.name,
          rollNo: input.rollNo,
          phone: input.phone,
          email: account.email,
          gender: input.gender,
          sports: input.sports,
          status: "pending",
          approvedBy: null,
        },
        permissions: registrationPermissions(userId, input.collegeId),
      });
      if (account.name !== input.name) await users.updateName({ userId, name: input.name });
      return res.json({ ok: true, id: current.$id });
    }

    const row = await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: ID.unique(),
      data: {
        userId,
        collegeId: input.collegeId,
        name: input.name,
        rollNo: input.rollNo,
        phone: input.phone,
        email: account.email,
        gender: input.gender,
        sports: input.sports,
        status: "pending",
        createdAt: new Date().toISOString(),
        overrideLateEntry: false,
        overrideFeeWaived: false,
      },
      permissions: registrationPermissions(userId, input.collegeId),
    });
    if (account.name !== input.name) await users.updateName({ userId, name: input.name });
    return res.json({ ok: true, id: row.$id });
  } catch (e) {
    error(e);
    const code = (e as { code?: number }).code;
    if (code === 409) return res.json({ ok: false, error: "already_registered" }, 409);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
