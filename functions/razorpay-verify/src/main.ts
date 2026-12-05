/**
 * razorpay-verify (STUB)
 *
 * Verifies the checkout handler response:
 *   expected = HMAC_SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)
 * and compares it to razorpay_signature with a constant-time compare.
 * On success, store razorpayPaymentId on the payment row and mark it verified.
 * Never store card, bank or VPA details.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { FnContext } from "../../_shared/types";

export function verifyCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string,
): boolean {
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function main({ res }: FnContext) {
  // TODO: parse { razorpay_order_id, razorpay_payment_id, razorpay_signature } from req.bodyJson.
  // TODO: verifyCheckoutSignature(..., process.env.RAZORPAY_KEY_SECRET).
  // TODO: update the payment row (status "verified", razorpayPaymentId) and
  //       logPaymentEvent "signature_verified" / "signature_failed".
  return res.json({ ok: false, error: "not_implemented" }, 501);
}
