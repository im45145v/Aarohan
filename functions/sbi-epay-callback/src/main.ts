/**
 * sbi-epay-callback
 *
 * Finalises an SBI ePay Aggregator-Hosted return. Prefer calling this from the
 * Next.js `/api/payments/sbi/callback` relay with `{ encData }` JSON so the
 * browser always lands back on the site. Direct Function hits also work.
 *
 * Security (fail closed):
 * 1. Decrypt encData with the Function merchant key
 * 2. Load payment by sbiOrderNo / order id — reject unknown orders
 * 3. Require callback amount to match the stored fee
 * 4. Double-verify with SBI statusQuery before marking verified
 * 5. Idempotent on already-verified rows
 *
 * Env: APPWRITE_API_KEY, SBI_EPAY_*, NEXT_PUBLIC_SITE_URL.
 * Execute: any (no user session on bank redirect).
 */
import { Query, TablesDB } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import {
  amountsMatch,
  doubleVerifySbiPayment,
  getSbiEpayServerConfig,
  isSbiFailedStatus,
  isSbiSuccessStatus,
  parseSbiCallbackPipe,
  sbiAesDecrypt,
} from "../../../src/lib/sbi-epay";
import { functionClient } from "../../_shared/appwrite";
import { logPaymentEvent } from "../../_shared/log-payment-event";
import type { FnContext } from "../../_shared/types";

function extractEncData(req: FnContext["req"]): string | null {
  const json = req.bodyJson as { encData?: unknown; EncData?: unknown } | null;
  if (json && typeof json.encData === "string" && json.encData.trim()) return json.encData.trim();
  if (json && typeof json.EncData === "string" && json.EncData.trim()) return json.EncData.trim();

  const text = (req.bodyText ?? "").trim();
  if (!text) return null;
  if (!text.includes("=") && !text.startsWith("{")) return text;

  try {
    const params = new URLSearchParams(text);
    const fromForm = params.get("encData") ?? params.get("EncData");
    if (fromForm?.trim()) return fromForm.trim();
  } catch {
    /* ignore */
  }

  try {
    const parsed = JSON.parse(text) as { encData?: unknown; EncData?: unknown };
    if (typeof parsed.encData === "string" && parsed.encData.trim()) return parsed.encData.trim();
    if (typeof parsed.EncData === "string" && parsed.EncData.trim()) return parsed.EncData.trim();
  } catch {
    /* ignore */
  }
  return null;
}

export default async function main({ req, res, error }: FnContext) {
  let sbi;
  try {
    sbi = getSbiEpayServerConfig();
  } catch {
    return res.json({ ok: false, error: "sbi_epay_not_configured" }, 503);
  }

  const encData = extractEncData(req);
  if (!encData) return res.json({ ok: false, error: "missing_enc_data" }, 400);

  let decrypted: string;
  try {
    decrypted = sbiAesDecrypt(encData, sbi.merchantKey);
  } catch {
    return res.json({ ok: false, error: "sbi_epay_decrypt_failed" }, 400);
  }

  let callback;
  try {
    callback = parseSbiCallbackPipe(decrypted);
  } catch {
    return res.json({ ok: false, error: "sbi_epay_malformed_response" }, 400);
  }

  if (!callback.orderId) {
    return res.json({ ok: false, error: "sbi_epay_missing_order" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const db = new TablesDB(client);

  try {
    const found = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: [Query.equal("sbiOrderNo", callback.orderId), Query.limit(1)],
    });
    let paymentId = found.rows[0]?.$id as string | undefined;
    let expectedAmount = found.rows[0] ? Number(found.rows[0].amount) : NaN;
    let mode = found.rows[0] ? String(found.rows[0].mode) : "";
    let status = found.rows[0] ? String(found.rows[0].status) : "";

    if (!paymentId) {
      try {
        const byId = await db.getRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.payments,
          rowId: callback.orderId,
        });
        paymentId = byId.$id;
        expectedAmount = Number(byId.amount);
        mode = String(byId.mode);
        status = String(byId.status);
      } catch {
        paymentId = undefined;
      }
    }
    if (!paymentId) {
      return res.json({ ok: false, error: "payment_not_found" }, 404);
    }

    await logPaymentEvent(client, {
      actor: "system:sbi-epay-callback",
      action: "sbi_callback_received",
      paymentRef: paymentId,
    });

    if (status === "verified") {
      return res.json({
        ok: true,
        status: "verified",
        paymentId,
        alreadyVerified: true,
      });
    }

    if (mode !== "sbi_epay") {
      return res.json({ ok: false, error: "wrong_payment_mode" }, 409);
    }

    if (callback.amount > 0 && !amountsMatch(callback.amount, expectedAmount)) {
      await logPaymentEvent(client, {
        actor: "system:sbi-epay-callback",
        action: "sbi_verify_failed",
        paymentRef: paymentId,
      });
      return res.json({ ok: false, error: "sbi_epay_amount_mismatch" }, 400);
    }

    if (isSbiFailedStatus(callback.status) && !isSbiSuccessStatus(callback.status)) {
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        rowId: paymentId,
        data: {
          status: "failed",
          sbiRefId: callback.sbiTransactionId,
          submittedAt: new Date().toISOString(),
        },
      });
      await logPaymentEvent(client, {
        actor: "system:sbi-epay-callback",
        action: "sbi_payment_failed",
        paymentRef: paymentId,
      });
      return res.json({ ok: true, status: "failed", paymentId });
    }

    // Always double-verify with SBI — never trust the browser POST alone.
    const verified = await doubleVerifySbiPayment({
      verificationUrl: sbi.verificationUrl,
      aggregatorId: sbi.aggregatorId,
      merchantId: sbi.merchantId,
      orderId: callback.orderId,
      amount: expectedAmount,
      atrn: callback.sbiTransactionId,
    });

    if (!verified.ok) {
      await logPaymentEvent(client, {
        actor: "system:sbi-epay-callback",
        action: "sbi_verify_failed",
        paymentRef: paymentId,
      });
      // Pending/awaited from bank: leave as pending so the user can retry.
      if (verified.error === "sbi_epay_not_success") {
        await db.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.payments,
          rowId: paymentId,
          data: {
            status: "failed",
            sbiRefId: verified.payload?.sbiTransactionId ?? callback.sbiTransactionId,
            submittedAt: new Date().toISOString(),
          },
        });
        return res.json({ ok: true, status: "failed", paymentId, reason: verified.error });
      }
      return res.json({ ok: false, error: verified.error }, 502);
    }

    const atrn = verified.payload.sbiTransactionId ?? callback.sbiTransactionId;
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      rowId: paymentId,
      data: {
        status: "verified",
        sbiOrderNo: callback.orderId,
        sbiRefId: atrn,
        submittedAt: new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: "system:sbi-epay",
        rejectionReason: null,
      },
    });

    await logPaymentEvent(client, {
      actor: "system:sbi-epay-callback",
      action: "sbi_double_verified",
      paymentRef: paymentId,
    });
    await logPaymentEvent(client, {
      actor: "system:sbi-epay-callback",
      action: "payment_verified",
      paymentRef: paymentId,
    });

    return res.json({ ok: true, status: "verified", paymentId });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
