/**
 * sbi-epay-initiate
 *
 * Starts Aggregator-Hosted SBI ePay checkout for the caller's registration.
 * - Auth: x-appwrite-user-id (execute: users)
 * - Amount always from settings/payment (never the request body)
 * - Only when activeMode = sbi_epay and sbiEpayEnabled
 * - Idempotent: reuses a pending/failed/rejected sbi_epay row for the registration
 * - Returns form fields for the browser to POST to SBI (EncryptTrans stays opaque)
 *
 * Env: APPWRITE_API_KEY, SBI_EPAY_MERCHANT_ID, SBI_EPAY_MERCHANT_KEY,
 *      SBI_EPAY_MODE (test|live), optional SBI_EPAY_AGGREGATOR_ID /
 *      SBI_EPAY_ACCOUNT_IDENTIFIER / SBI_EPAY_*_URL, NEXT_PUBLIC_SITE_URL.
 */
import { ID, Query, TablesDB } from "node-appwrite";
import { DATABASE_ID, SETTINGS_PAYMENT_ROW_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { paymentPermissions } from "../../../src/lib/appwrite/permissions";
import {
  buildSbiRequestPipe,
  formatSbiAmount,
  getSbiEpayServerConfig,
  sbiAesEncrypt,
  sbiCallbackUrl,
} from "../../../src/lib/sbi-epay";
import { functionClient } from "../../_shared/appwrite";
import { logPaymentEvent } from "../../_shared/log-payment-event";
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const body = (req.bodyJson ?? {}) as { registrationId?: string };
  const registrationId = typeof body.registrationId === "string" ? body.registrationId.trim() : "";
  if (!registrationId) return res.json({ ok: false, error: "missing_fields" }, 400);

  let sbi;
  try {
    sbi = getSbiEpayServerConfig();
  } catch {
    return res.json({ ok: false, error: "sbi_epay_not_configured" }, 503);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);

  try {
    const settings = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.settings,
      rowId: SETTINGS_PAYMENT_ROW_ID,
    });

    if (settings.activeMode !== "sbi_epay" || settings.sbiEpayEnabled === false) {
      return res.json({ ok: false, error: "sbi_epay_disabled" }, 403);
    }

    const amount = Number(settings.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.json({ ok: false, error: "invalid_amount" }, 500);
    }

    const reg = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
    });
    if (String(reg.userId) !== userId) {
      return res.json({ ok: false, error: "not_owner" }, 403);
    }
    if (String(reg.status) !== "approved") {
      return res.json({ ok: false, error: "registration_not_approved" }, 403);
    }

    const collegeId = String(reg.collegeId ?? "");
    const existing = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: [Query.equal("registrationId", registrationId), Query.limit(5)],
    });

    const verified = existing.rows.find((p) => String(p.status) === "verified");
    if (verified) {
      return res.json({ ok: false, error: "already_paid", paymentId: verified.$id }, 409);
    }

    const reusable = existing.rows.find((p) => {
      const status = String(p.status);
      return (
        String(p.mode) === "sbi_epay" &&
        (status === "pending" || status === "failed" || status === "rejected")
      );
    });

    const now = new Date().toISOString();
    let paymentId: string;
    let reused = false;

    if (reusable) {
      paymentId = reusable.$id;
      reused = true;
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: paymentId,
        data: {
          mode: "sbi_epay",
          amount,
          status: "pending",
          sbiOrderNo: paymentId,
          sbiRefId: null,
          rejectionReason: null,
          reviewedAt: null,
          reviewedBy: null,
          submittedAt: now,
        },
        permissions: paymentPermissions(userId, collegeId),
      });
    } else if (existing.rows[0]) {
      // Migrate an old unpaid row (e.g. manual_upi pending) onto SBI.
      const row = existing.rows[0];
      const status = String(row.status);
      if (status === "pending_review" || status === "duplicate_flagged") {
        return res.json({ ok: false, error: "payment_under_review" }, 409);
      }
      paymentId = row.$id;
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: paymentId,
        data: {
          mode: "sbi_epay",
          amount,
          status: "pending",
          sbiOrderNo: paymentId,
          sbiRefId: null,
          utr: null,
          rejectionReason: null,
          reviewedAt: null,
          reviewedBy: null,
          submittedAt: now,
        },
        permissions: paymentPermissions(userId, collegeId),
      });
    } else {
      const created = await db.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: ID.unique(),
        data: {
          registrationId,
          mode: "sbi_epay",
          amount,
          status: "pending",
          submittedAt: now,
        },
        permissions: paymentPermissions(userId, collegeId),
      });
      paymentId = created.$id;
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: paymentId,
        data: { sbiOrderNo: paymentId },
      });
    }

    const callback = sbiCallbackUrl(sbi.siteUrl);
    const pipe = buildSbiRequestPipe({
      merchantId: sbi.merchantId,
      amount,
      successUrl: callback,
      failUrl: callback,
      orderId: paymentId,
      customerId: userId,
      otherDetails: `reg:${registrationId}`,
      aggregatorId: sbi.aggregatorId,
    });
    const encryptTrans = sbiAesEncrypt(pipe, sbi.merchantKey);

    let multiAccount: string | undefined;
    if (sbi.accountIdentifier) {
      const multiPipe = `${formatSbiAmount(amount)}|INR|${sbi.accountIdentifier}`;
      multiAccount = sbiAesEncrypt(multiPipe, sbi.merchantKey);
    }

    await logPaymentEvent(client, {
      actor: userId,
      action: reused ? "order_reused" : "sbi_initiated",
      paymentRef: paymentId,
    });

    return res.json({
      ok: true,
      paymentId,
      amount,
      form: {
        action: sbi.paymentUrl,
        EncryptTrans: encryptTrans,
        merchIdVal: sbi.merchantId,
        ...(multiAccount ? { MultiAccountInstructionDtls: multiAccount } : {}),
      },
    });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
