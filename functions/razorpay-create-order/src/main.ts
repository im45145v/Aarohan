/**
 * razorpay-create-order (DEPRECATED)
 *
 * Razorpay checkout is deprecated while the college runs SBI ePay only.
 * Code kept for a future re-enable; runtime always refuses.
 *
 * Historical intent: create a Razorpay order when settings/payment had
 * razorpayEnabled and activeMode = "razorpay".
 */
import type { FnContext } from "../../_shared/types";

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
