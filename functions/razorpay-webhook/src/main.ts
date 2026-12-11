/**
 * razorpay-webhook (DEPRECATED)
 *
 * Razorpay webhooks are ignored while SBI ePay is the live gateway.
 * Signature helper kept for a future re-enable.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { FnContext } from "../../_shared/types";

export function verifyWebhookSignature(body: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(body).digest("hex");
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
