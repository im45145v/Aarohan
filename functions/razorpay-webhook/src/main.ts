/**
 * razorpay-webhook (STUB)
 *
 * Receives Razorpay webhooks (payment.captured, payment.failed, refund.processed).
 * Verify X-Razorpay-Signature = HMAC_SHA256(raw body, RAZORPAY_WEBHOOK_SECRET)
 * before reading the body. Idempotent: key on the Razorpay event ID / payment
 * ID so a retried webhook is a no-op.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { FnContext } from "../../_shared/types";

export function verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature ?? "", "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function main({ req, res }: FnContext) {
  // TODO: verifyWebhookSignature(req.bodyText, req.headers["x-razorpay-signature"], env secret) else 401.
  // TODO: map the event to the payment row by razorpayOrderId; update status.
  // TODO: logPaymentEvent({ actor: "system:razorpay-webhook", action: "webhook_received", paymentRef }).
  void req;
  return res.json({ ok: false, error: "not_implemented" }, 501);
}
