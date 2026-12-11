/** Row shapes as returned by the Appwrite web SDK (only the fields the UI reads). */
export interface BaseRow {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
}

export type EventStatus = "scheduled" | "live" | "completed" | "cancelled";

export interface EventRow extends BaseRow {
  sport: string;
  day: number;
  start: string;
  end?: string | null;
  venueId?: string | null;
  title?: string | null;
  status: EventStatus;
  homeCollegeId?: string | null;
  awayCollegeId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  round?: string | null;
  progress?: string | null;
}

export interface VenueRow extends BaseRow {
  name: string;
  category: string;
  sport?: string | null;
  mapX?: number | null;
  mapY?: number | null;
  slug: string;
  mapsUrl?: string | null;
}

export interface CollegeRow extends BaseRow {
  slug: string;
  name: string;
  shortName: string;
  logoFileId?: string | null;
  isHost?: boolean | null;
}

export type MedalKind = "gold" | "silver" | "bronze";

export interface ResultRow extends BaseRow {
  eventId: string;
  collegeId: string;
  medal: MedalKind;
  published: boolean;
}

export type RegistrationStatus = "pending" | "approved" | "rejected";

export interface RegistrationRow extends BaseRow {
  userId: string;
  collegeId: string;
  /** Participant display name (from the account / form). Optional on older rows. */
  name?: string | null;
  rollNo: string;
  phone: string;
  email: string;
  gender: "male" | "female";
  sports: string[];
  status: RegistrationStatus;
  approvedBy?: string | null;
  overrideLateEntry?: boolean | null;
  overrideFeeWaived?: boolean | null;
  overrideNote?: string | null;
  createdAt: string;
  teamId?: string | null;
  checkedIn?: boolean;
  checkedInAt?: string | null;
  checkedInBy?: string | null;
}

export type PaymentStatus =
  | "pending"
  | "pending_review"
  | "duplicate_flagged"
  | "verified"
  | "rejected"
  | "failed"
  | "refunded";

export interface PaymentRow extends BaseRow {
  registrationId: string;
  mode: string;
  amount: number;
  status: PaymentStatus;
  utr?: string | null;
  rejectionReason?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  /** Merchant order number sent to SBI ePay (usually the payment row ID). */
  sbiOrderNo?: string | null;
  /** SBI ATRN / reference ID after a successful capture. */
  sbiRefId?: string | null;
}

export interface PaymentSettings {
  activeMode: string;
  upiId?: string | null;
  payeeName?: string | null;
  amount: number;
  /** Deprecated. Kept on the row; runtime ignores it. */
  razorpayEnabled?: boolean;
  /** Primary gateway switch for SBI ePay. Missing on old rows → treat as enabled. */
  sbiEpayEnabled?: boolean;
  /** Participant-facing help under the pay card. */
  instructions?: string | null;
  /** Optional UPI transaction note (`tn`) for the deprecated manual UPI path. */
  upiNote?: string | null;
}
