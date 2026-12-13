/**
 * submit-utr (DEPRECATED path — kept for re-enable)
 *
 * Manual UPI UTR submission. Currently refused unless settings/payment has
 * activeMode = "manual_upi" again (ACTIVE_PAYMENT_MODES must also include it).
 * While SBI ePay is the live gateway this Function returns mode_disabled.
 *
 * Historical behaviour:
 * - requires the caller to own the registration (via x-appwrite-user-id)
 * - validates the UTR format (exactly 12 digits)
 * - rejects UTRs already claimed by another registration
 * - creates or updates the payment row as "pending_review"
 * - logs through _shared/log-payment-event.ts
 */
import { ID, Query, TablesDB } from "node-appwrite";
import {
  DATABASE_ID,
  isActivePaymentMode,
  SETTINGS_PAYMENT_ROW_ID,
  TABLES,
} from "../../../src/lib/appwrite/ids";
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
    const settings = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.settings,
      rowId: SETTINGS_PAYMENT_ROW_ID,
    });
    if (String(settings.activeMode) !== "manual_upi" || !isActivePaymentMode(settings.activeMode)) {
      return res.json(
        {
          ok: false,
          error: "mode_disabled",
          message: "Manual UPI is deprecated. Pay with SBI ePay from the dashboard.",
        },
        403,
      );
    }

    // Check caller owns the registration
    const reg = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
    });

    if (reg.userId !== userId) {
      return res.json({ ok: false, error: "not_owner" }, 403);
    }

    // Unique index on utr: reject reuse by another registration (fail closed).
    const existing = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: [Query.equal("utr", trimmedUtr), Query.limit(100)],
    });
    const claimedElsewhere = existing.rows.some(
      (p: unknown) => (p as { registrationId: string }).registrationId !== registrationId,
    );
    if (claimedElsewhere) {
      return res.json({ ok: false, error: "duplicate_utr" }, 409);
    }

    // Find or create payment row
    const payments = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: [Query.equal("registrationId", registrationId), Query.limit(1)],
    });

    const now = new Date().toISOString();
    let paymentId: string;
    const status = "pending_review";

    if (payments.rows.length > 0) {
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
          mode: "manual_upi",
          amount: settings.amount || 942.82,
          status,
          utr: trimmedUtr,
          submittedAt: now,
        },
      });
      paymentId = payment.$id;
    }

    await logPaymentEvent(client, {
      actor: userId,
      action: "utr_submitted",
      paymentRef: paymentId,
    });

    return res.json({ ok: true, paymentId, isDuplicate: false });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
