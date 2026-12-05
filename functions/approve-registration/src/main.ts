/**
 * approve-registration (STUB)
 *
 * The only way a POC changes a registration's status. POCs have read, not
 * update, on registration rows. This Function uses the API key and:
 * - identifies the caller from the x-appwrite-user-id header
 * - loads the registration and its college slug
 * - allows the call only if the caller is in `poc-<slug>` or in `admins`
 * - writes only `status` (approved | rejected) and `approvedBy` (the caller's
 *   user ID). No other attributes may change here.
 *
 * Env (Function only): APPWRITE_API_KEY.
 */
import type { FnContext } from "../../_shared/types";

export default async function main({ req, res, log }: FnContext) {
  // TODO: const userId = req.headers["x-appwrite-user-id"]; 401 if missing.
  // TODO: parse { registrationId, status } from req.bodyJson; status must be
  //       "approved" or "rejected" (never an arbitrary string).
  // TODO: load the registration; resolve college slug from collegeId.
  // TODO: Teams.listMemberships(pocTeamId(slug)) must include userId, or the
  //       caller is in team `admins`. Otherwise 403.
  // TODO: updateRow with { status, approvedBy: userId } only.
  // TODO: write a narrow audit (actor, action, registrationId — no PII),
  //       payment_events-style. Add a registration_events table if payments
  //       should stay payment-only.
  log(`approve-registration stub called: ${req.method}`);
  return res.json({ ok: false, error: "not_implemented" }, 501);
}
