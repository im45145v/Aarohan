/**
 * razorpay-create-order (STUB)
 *
 * Creates a Razorpay order for a registration, only when settings/payment has
 * razorpayEnabled = true and activeMode = "razorpay" (the admin switch).
 *
 * Idempotent: if the registration already has a payments row with a
 * razorpayOrderId in status "pending", return that order instead of creating
 * a new one. Use the payment row ID as the Razorpay `receipt`.
 *
 * Env (Function only): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, APPWRITE_API_KEY.
 */
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, log }: FnContext) {
  // TODO: read the caller from the x-appwrite-user-id header; reject if missing.
  // TODO: load settings/payment; 403 unless razorpayEnabled && activeMode === "razorpay".
  // TODO: load the caller's registration; amount comes from settings, never the request.
  // TODO: find an existing pending razorpay payment row -> return it (logPaymentEvent "order_reused").
  // TODO: else POST https://api.razorpay.com/v1/orders with basic auth (key id/secret),
  //       store only razorpayOrderId on the payment row, logPaymentEvent "order_created".
  log(`razorpay-create-order stub called: ${req.method}`);
  return res.json({ ok: false, error: "not_implemented" }, 501);
}
