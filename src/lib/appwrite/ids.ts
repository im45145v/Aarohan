/** Appwrite resource IDs shared by the app, scripts and Functions. */
export const DATABASE_ID = "aarohan";

export const TABLES = {
  colleges: "colleges",
  registrations: "registrations",
  events: "events",
  venues: "venues",
  results: "results",
  payments: "payments",
  paymentEvents: "payment_events",
  settings: "settings",
} as const;

export const BUCKETS = {
  collegeLogos: "college-logos",
} as const;

export const SETTINGS_PAYMENT_ROW_ID = "payment";
/** Row in `settings` holding the page-visibility levels. Readable by everyone; it holds no personal data. */
export const SETTINGS_VISIBILITY_ROW_ID = "visibility";

/** Appwrite Function that creates the signed-in user's registration row with the right permissions. */
export const REGISTER_FUNCTION_ID = "create-registration";

/** Admin-only Function that saves page visibility and syncs events/venues/results read permissions. */
export const SET_VISIBILITY_FUNCTION_ID = "set-visibility";

/** Admin-only Function that updates settings/payment (UPI ID, payee name, fee). */
export const SET_PAYMENT_FUNCTION_ID = "set-payment";

/** POC/admin Function that approves or rejects registrations. */
export const APPROVE_REGISTRATION_FUNCTION_ID = "approve-registration";

/** Staff Function that resolves Appwrite account names for registration cards. */
export const RESOLVE_PARTICIPANT_NAMES_FUNCTION_ID = "resolve-participant-names";

/** Participant Function that records a UTR for manual UPI payment (deprecated). */
export const SUBMIT_UTR_FUNCTION_ID = "submit-utr";

/** Admin-only Function that verifies or rejects a payment. */
export const REVIEW_PAYMENT_FUNCTION_ID = "review-payment";

/** Participant Function that starts an SBI ePay Aggregator-Hosted checkout. */
export const SBI_EPAY_INITIATE_FUNCTION_ID = "sbi-epay-initiate";

/** Public Function that finalises an SBI ePay callback (double-verify + mark paid). */
export const SBI_EPAY_CALLBACK_FUNCTION_ID = "sbi-epay-callback";

/** Function that generates a signed QR token for the authenticated user's pass. */
export const GENERATE_QR_TOKEN_FUNCTION_ID = "generate-qr-token";

/** Staff-only Function that verifies a QR token and returns participant details. */
export const VERIFY_QR_TOKEN_FUNCTION_ID = "verify-qr-token";

/** Staff-only Function that marks a participant as checked in. */
export const MARK_CHECK_IN_FUNCTION_ID = "mark-check-in";

export const REGISTRATION_STATUS = ["pending", "approved", "rejected"] as const;
export const EVENT_STATUS = ["scheduled", "live", "completed", "cancelled"] as const;
export const MEDALS = ["gold", "silver", "bronze"] as const;
/**
 * All modes that may exist on payment/settings rows. Kept for schema history.
 * Runtime enablement is `ACTIVE_PAYMENT_MODES` — everything else is deprecated
 * (code kept, not selectable / not accepted by gateways).
 */
export const PAYMENT_MODES = ["manual_upi", "razorpay", "email_gateway", "sbi_epay"] as const;
/** Currently live checkout mode(s). Flip this when re-enabling UPI/Razorpay. */
export const ACTIVE_PAYMENT_MODES = ["sbi_epay"] as const;
export const DEPRECATED_PAYMENT_MODES = ["manual_upi", "razorpay", "email_gateway"] as const;
export const DEFAULT_PAYMENT_MODE = "sbi_epay" as const;
export const PAYMENT_STATUS = [
  "pending",
  "pending_review",
  "duplicate_flagged",
  "verified",
  "rejected",
  "failed",
  "refunded",
] as const;
/**
 * PRIVATE. Used only to place a participant in a men's or women's category.
 * Never shown on public pages or the medal table.
 * TODO(confirm): match the options on the committee's current registration form.
 */
export const GENDERS = ["male", "female"] as const;

export type Medal = (typeof MEDALS)[number];
export type PaymentMode = (typeof PAYMENT_MODES)[number];
export type ActivePaymentMode = (typeof ACTIVE_PAYMENT_MODES)[number];

export function isActivePaymentMode(value: unknown): value is ActivePaymentMode {
  return typeof value === "string" && (ACTIVE_PAYMENT_MODES as readonly string[]).includes(value);
}

export function isDeprecatedPaymentMode(value: unknown): boolean {
  return typeof value === "string" && (DEPRECATED_PAYMENT_MODES as readonly string[]).includes(value);
}
