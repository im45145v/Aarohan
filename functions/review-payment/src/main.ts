/**
 * review-payment
 *
 * Verifies or rejects a payment (admin-only). This Function:
 * - requires the caller to be in the "admins" team
 * - validates the action ("verify" or "reject")
 * - for rejections, requires a short reason
 * - updates the payment row with the new status, reviewer ID and timestamp
 * - logs every action to payment_events
 * - emails the participant when the payment becomes verified or rejected.
 *   A mail failure does not undo the review; the response then has
 *   `emailSent: false`.
 *
 * Deploy as Function ID "review-payment", runtime Node, execute access "users",
 * env APPWRITE_API_KEY (messages.write, users.read, rows read+write, teams
 * read), COMMITTEE_EMAIL, NEXT_PUBLIC_SITE_URL. Needs one enabled Messaging
 * email provider.
 */
import { Query, TablesDB, Teams } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { dashboardUrlFromSite } from "../../../src/lib/approval-email";
import {
  paymentRejectedEmail,
  paymentVerifiedEmail,
  shouldEmailPayment,
} from "../../../src/lib/participant-email";
import { functionClient } from "../../_shared/appwrite";
import { logPaymentEvent } from "../../_shared/log-payment-event";
import { deliverParticipantEmail, mailClients, participantName } from "../../_shared/send-participant-email";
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

  const dynamicKey = req.headers["x-appwrite-key"];
  const client = functionClient(dynamicKey);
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
    const payment = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      rowId: paymentId,
    });
    const previousStatus = payment.status;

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

    await logPaymentEvent(client, {
      actor: userId,
      action: action === "verify" ? "payment_verified" : "payment_rejected",
      paymentRef: paymentId,
    });

    if (!shouldEmailPayment(previousStatus, newStatus)) {
      return res.json({ ok: true, status: newStatus });
    }

    let emailSent = false;
    try {
      const registration = await db.getRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.registrations,
        rowId: String(payment.registrationId ?? ""),
      });
      const clients = mailClients(dynamicKey, client);
      const name = await participantName(clients, String(registration.userId ?? ""));
      const input = {
        name,
        linkUrl: dashboardUrlFromSite(process.env.NEXT_PUBLIC_SITE_URL ?? ""),
        committeeEmail: process.env.COMMITTEE_EMAIL ?? "",
      };
      const message =
        newStatus === "verified"
          ? paymentVerifiedEmail(input)
          : paymentRejectedEmail({ ...input, reason: reason ?? "" });
      emailSent = await deliverParticipantEmail(
        clients,
        registration.email,
        message,
        (msg) => error(msg),
        "Payment email",
      );
    } catch {
      error("Payment email failed");
    }

    return res.json({ ok: true, status: newStatus, emailSent });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
