/**
 * Pure check-in gating helpers shared by the scanner UI, mark-check-in Function,
 * and unit tests.
 *
 * Payment rule: only status `verified` unlocks check-in. The scanner previously
 * also accepted a legacy `"submitted"` label, but that was never a real
 * `payments.status` value (see PAYMENT_STATUS). Fee waivers (`overrideFeeWaived`)
 * stay unused and do not open the gate.
 */

export type CheckInPaymentStatus = string | null | undefined;

/** True when payment is verified for gate entry. Fail closed for anything else. */
export function isPaymentVerifiedForCheckIn(status: CheckInPaymentStatus): boolean {
  return status === "verified";
}

export function canMarkCheckIn(opts: {
  registrationStatus: string | null | undefined;
  paymentStatus: CheckInPaymentStatus;
  checkedIn?: boolean | null;
}): boolean {
  return (
    opts.registrationStatus === "approved" &&
    isPaymentVerifiedForCheckIn(opts.paymentStatus) &&
    !opts.checkedIn
  );
}
