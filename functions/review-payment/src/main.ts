/**
 * review-payment
 *
 * Verifies or rejects a payment (admin-only). This Function:
 * - requires the caller to be in the "admins" team
 * - validates the action ("verify" or "reject")
 * - for rejections, requires a short reason
 * - updates the payment row with the new status, reviewer ID and timestamp
 * - logs every action to payment_events
 *
 * Deploy as Function ID "review-payment", runtime Node, execute access "users",
 * env APPWRITE_API_KEY with databases/tables rows read+write and teams read.
 */
import { Query, TablesDB, Teams } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { functionClient } from "../../_shared/appwrite";
import { logPaymentEvent } from "../../_shared/log-payment-event";
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const { paymentId, action, reason } = req.bodyJson as {
    paymentId?: string;
    action?: string;
    reason?: string;
  };

  if (!paymentId || !action) {
    return res.json({ ok: false, error: "missing_fields" }, 400);
  }

  if (action !== "verify" && action !== "reject") {
    return res.json({ ok: false, error: "invalid_action" }, 400);
  }

  if (action === "reject" && (!reason || reason.trim().length === 0)) {
    return res.json({ ok: false, error: "reason_required" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);
  const teams = new Teams(client);

  try {
    // Check caller is in admins team
    const memberships = await teams.listMemberships({
      teamId: "admins",
      queries: [Query.equal("userId", userId), Query.limit(1)],
    });

    if (memberships.memberships.length === 0) {
      return res.json({ ok: false, error: "not_admin" }, 403);
    }

    const now = new Date().toISOString();
    const newStatus = action === "verify" ? "verified" : "rejected";

    // Update payment
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      rowId: paymentId,
      data: {
        status: newStatus,
        reviewedAt: now,
        reviewedBy: userId,
        rejectionReason: action === "reject" ? reason!.trim() : null,
      },
    });

    // Log the event
    await logPaymentEvent(client, {
      actor: userId,
      action: action === "verify" ? "payment_verified" : "payment_rejected",
      paymentRef: paymentId,
    });

    return res.json({ ok: true, status: newStatus });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
