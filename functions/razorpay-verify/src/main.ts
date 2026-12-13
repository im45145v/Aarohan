/**
 * razorpay-verify (DEPRECATED)
 *
 * Razorpay checkout is deprecated while the college runs SBI ePay only.
 * HMAC verification helpers below stay for a future re-enable.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { FnContext } from "../../_shared/types";

/** Kept for unit reuse / future re-enable. Not called while deprecated. */
export function verifyCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string,
): boolean {
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export default async function main({ res }: FnContext) {
  return res.json(
    {
      ok: false,
      error: "razorpay_deprecated",
      message: "Razorpay is disabled. Use SBI ePay (activeMode=sbi_epay).",
    },
    503,
  );
}
