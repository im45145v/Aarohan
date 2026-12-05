/**
 * submit-utr
 *
 * Validates and records a UTR (UPI Transaction Reference) for a registration's
 * payment. This Function:
 * - requires the caller to own the registration (via x-appwrite-user-id)
 * - validates the UTR format (exactly 12 digits)
 * - flags duplicates: if the same UTR is already used on another payment row,
 *   the new one gets status "duplicate_flagged" rather than being rejected
 * - creates or updates the payment row as "pending_review" (or "duplicate_flagged")
 * - logs the submission through _shared/log-payment-event.ts
 *
 * Deploy as Function ID "submit-utr", runtime Node, execute access "users",
 * env APPWRITE_API_KEY with databases/tables rows read+write.
 */
import { ID, Query, TablesDB } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { functionClient } from "../../_shared/appwrite";
import { logPaymentEvent } from "../../_shared/log-payment-event";
import type { FnContext } from "../../_shared/types";

const UTR_PATTERN = /^[0-9]{12}$/;

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const { registrationId, utr } = req.bodyJson as { registrationId?: string; utr?: string };

  if (!registrationId || !utr) {
    return res.json({ ok: false, error: "missing_fields" }, 400);
  }

  const trimmedUtr = utr.trim();
  if (!UTR_PATTERN.test(trimmedUtr)) {
    return res.json({ ok: false, error: "invalid_utr_format" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);

  try {
    // Check caller owns the registration
    const reg = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
    });

    if (reg.userId !== userId) {
      return res.json({ ok: false, error: "not_owner" }, 403);
    }

    // Check for duplicate UTR (excluding this registration's own payment)
    const existing = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: [Query.equal("utr", trimmedUtr), Query.limit(100)],
    });

    const otherPayments = existing.rows.filter(
      (p: unknown) => (p as { registrationId: string }).registrationId !== registrationId,
    );
    const isDuplicate = otherPayments.length > 0;
    const status = isDuplicate ? "duplicate_flagged" : "pending_review";

    // Find or create payment row
    const payments = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: [Query.equal("registrationId", registrationId), Query.limit(1)],
    });

    const now = new Date().toISOString();
    let paymentId: string;

    if (payments.rows.length > 0) {
      // Update existing payment
      const payment = payments.rows[0];
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: payment.$id,
        data: {
          utr: trimmedUtr,
          status,
          submittedAt: now,
          rejectionReason: null,
          reviewedAt: null,
          reviewedBy: null,
        },
      });
      paymentId = payment.$id;
    } else {
      // Create new payment row
      const settings = await db.getRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.settings,
        rowId: "payment",
      });

      const payment = await db.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: ID.unique(),
        data: {
          registrationId,
          mode: "upi_manual",
          amount: settings.amount || 942.82,
          status,
          utr: trimmedUtr,
          submittedAt: now,
        },
      });
      paymentId = payment.$id;
    }

    // Log the event
    await logPaymentEvent(client, {
      actor: userId,
      action: isDuplicate ? "utr_duplicate_flagged" : "utr_submitted",
      paymentRef: paymentId,
    });

    return res.json({ ok: true, paymentId, isDuplicate });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
