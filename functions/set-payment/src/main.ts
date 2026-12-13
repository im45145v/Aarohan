/**
 * set-payment
 *
 * Admin-only. Updates the settings/payment row (UPI ID, payee name, fee, mode).
 * Caller: x-appwrite-user-id must be a member of team `admins`.
 *
 * Deploy as Function ID "set-payment" (SET_PAYMENT_FUNCTION_ID), runtime Node,
 * execute access "users", API key scopes: databases/tables/rows read+write,
 * teams.read.
 */
import { Permission, Role, TablesDB, Teams } from "node-appwrite";
import { ADMINS_TEAM_ID } from "../../../src/data/colleges";
import {
  DATABASE_ID,
  SETTINGS_PAYMENT_ROW_ID,
  TABLES,
} from "../../../src/lib/appwrite/ids";
import { validatePaymentSettingsInput } from "../../../src/lib/payment-settings";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

const admins = Role.team(ADMINS_TEAM_ID);
const PAYMENT_ROW_PERMISSIONS = [Permission.read(Role.users()), Permission.update(admins)];

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const client = functionClient(req.headers["x-appwrite-key"]);
  try {
    const members = await new Teams(client).listMemberships({ teamId: ADMINS_TEAM_ID });
    if (!members.memberships.some((m) => m.userId === userId && m.confirm)) {
      return res.json({ ok: false, error: "forbidden" }, 403);
    }

    const parsed = validatePaymentSettingsInput(req.bodyJson ?? {});
    if (!parsed.ok) {
      return res.json({ ok: false, error: parsed.error, field: parsed.field }, 400);
    }

    const db = new TablesDB(client);
    const settings = parsed.value;
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.settings,
      rowId: SETTINGS_PAYMENT_ROW_ID,
      data: {
        activeMode: settings.activeMode,
        upiId: settings.upiId,
        payeeName: settings.payeeName,
        amount: settings.amount,
        razorpayEnabled: false,
        sbiEpayEnabled: settings.sbiEpayEnabled,
        instructions: settings.instructions,
        upiNote: settings.upiNote,
      },
      permissions: PAYMENT_ROW_PERMISSIONS,
    });

    return res.json({ ok: true, settings });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
