/**
 * email-gateway-skeleton (STUB)
 *
 * Deprecated / future payment mode ("email_gateway"): parse UPI credit alert emails
 * sent to the committee mailbox (COMMITTEE_EMAIL) and match them to submitted
 * UTRs, so manual UPI payments can be confirmed without eyeballing a bank app.
 *
 * Matching rules (planned):
 * - Normalise the UTR (digits only, 12 chars for UPI).
 * - Exactly one `payments` row with that utr and status "submitted" and the
 *   same amount -> mark "verified", logPaymentEvent "utr_matched".
 * - A UTR already verified on another row -> set flaggedDuplicate, log
 *   "utr_duplicate_flagged", leave for an admin.
 * - Never store the email body, sender name or account numbers.
 */
import type { FnContext } from "../../_shared/types";

export function normaliseUtr(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 12 ? digits : null;
}

export default async function main({ res }: FnContext) {
  // TODO: choose the inbound source (IMAP poll on a schedule, or a mail provider webhook).
  // TODO: extract { utr, amount } only; discard everything else immediately.
  return res.json({ ok: false, error: "not_implemented" }, 501);
}
