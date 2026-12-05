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

/** Appwrite Function that creates the signed-in user's registration row with the right permissions. */
export const REGISTER_FUNCTION_ID = "create-registration";

export const REGISTRATION_STATUS = ["pending", "approved", "rejected"] as const;
export const EVENT_STATUS = ["scheduled", "live", "completed", "cancelled"] as const;
export const MEDALS = ["gold", "silver", "bronze"] as const;
export const PAYMENT_MODES = ["manual_upi", "razorpay", "email_gateway"] as const;
export const PAYMENT_STATUS = ["pending", "submitted", "verified", "failed", "refunded"] as const;
/**
 * PRIVATE. Used only to place a participant in a men's or women's category.
 * Never shown on public pages or the medal table.
 * TODO(confirm): match the options on the committee's current registration form.
 */
export const GENDERS = ["male", "female", "other"] as const;

export type Medal = (typeof MEDALS)[number];
export type PaymentMode = (typeof PAYMENT_MODES)[number];
