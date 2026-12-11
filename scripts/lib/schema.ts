/**
 * Appwrite schema as code. `scripts/appwrite-setup.ts` applies this
 * idempotently. Appwrite 1.8+ calls collections "tables", attributes
 * "columns", documents "rows" and documentSecurity "rowSecurity"; this file
 * uses the new names.
 *
 * Privacy (DPDP Act): registrations hold the participant's roll no, phone and email.
 * Only that participant, their college's POC team and admins can read the row
 * (row permissions). `gender` is private. No other table stores contact details.
 * Payments store gateway order/payment IDs only (SBI ePay / Razorpay), never
 * card or bank data.
 */
import { Permission, Role } from "node-appwrite";
import { SPORT_EVENT_IDS } from "../../src/data/sports";
import { ADMINS_TEAM_ID } from "../../src/data/colleges";
import {
  EVENT_STATUS,
  GENDERS,
  MEDALS,
  PAYMENT_MODES,
  PAYMENT_STATUS,
  REGISTRATION_STATUS,
  TABLES,
} from "../../src/lib/appwrite/ids";

export type ColumnDef =
  | { type: "varchar"; key: string; size: number; required?: boolean; default?: string; array?: boolean }
  | {
      type: "enum";
      key: string;
      elements: readonly string[];
      required?: boolean;
      default?: string;
      array?: boolean;
    }
  | { type: "integer"; key: string; required?: boolean; min?: number; max?: number; default?: number }
  | { type: "float"; key: string; required?: boolean; min?: number; max?: number; default?: number }
  | { type: "boolean"; key: string; required?: boolean; default?: boolean }
  | { type: "datetime"; key: string; required?: boolean };

export interface IndexDef {
  key: string;
  type: "key" | "unique" | "fulltext";
  columns: string[];
}

export interface TableDef {
  id: string;
  name: string;
  /** Table-level permissions. Row permissions are added per row when rowSecurity is on. */
  permissions: string[];
  /**
   * True when page visibility owns this table's read permissions. Setup sets
   * `permissions` only when the table is first created (admins only) and never
   * changes them afterwards; the set-visibility Function and
   * `npm run appwrite:visibility` do.
   */
  visibilityManaged?: boolean;
  rowSecurity: boolean;
  columns: ColumnDef[];
  indexes: IndexDef[];
  /** Notes for humans; surfaced in the README. */
  notes?: string;
}

const admins = Role.team(ADMINS_TEAM_ID);
const adminWrite = [Permission.create(admins), Permission.update(admins), Permission.delete(admins)];

/**
 * Columns that were dropped from the schema. Setup removes them only while the
 * table has no rows, so it can never destroy submitted data.
 */
export const RETIRED_COLUMNS: Record<string, string[]> = {
  [TABLES.registrations]: [
    "consentProcessing",
    "consentPublish",
    "consentMarketing",
    "consentAt",
    "consentVersion",
  ],
};

export const SCHEMA: TableDef[] = [
  {
    id: TABLES.colleges,
    name: "Colleges",
    permissions: [Permission.read(Role.any()), ...adminWrite],
    rowSecurity: false,
    columns: [
      { type: "varchar", key: "name", size: 128, required: true },
      { type: "varchar", key: "shortName", size: 64, required: true },
      { type: "varchar", key: "slug", size: 64, required: true },
      { type: "varchar", key: "logoFileId", size: 64 },
      { type: "varchar", key: "pocTeamId", size: 64, required: true },
      { type: "boolean", key: "isHost", default: false },
    ],
    indexes: [{ key: "slug_unique", type: "unique", columns: ["slug"] }],
  },
  {
    id: TABLES.registrations,
    name: "Registrations",
    // Only admins at table level. Each row is readable by its participant and
    // its college's POC team (read only). Status changes go through the
    // approve-registration Function, which uses the API key. See
    // src/lib/appwrite/permissions.ts.
    permissions: [Permission.read(admins), ...adminWrite],
    rowSecurity: true,
    columns: [
      { type: "varchar", key: "userId", size: 64, required: true },
      { type: "varchar", key: "collegeId", size: 64, required: true },
      // Display name (synced from the Appwrite account / registration form). Staff lists use this, never email as the primary label.
      { type: "varchar", key: "name", size: 128 },
      { type: "varchar", key: "rollNo", size: 32, required: true },
      { type: "varchar", key: "phone", size: 16, required: true },
      // The account email at registration time. Read-only in the form.
      { type: "varchar", key: "email", size: 254, required: true },
      // PRIVATE: category placement only. Never public, never on the medal table.
      { type: "enum", key: "gender", elements: GENDERS, required: true },
      { type: "enum", key: "sports", elements: SPORT_EVENT_IDS, array: true },
      { type: "enum", key: "status", elements: REGISTRATION_STATUS, default: "pending" },
      { type: "varchar", key: "approvedBy", size: 64 },
      // Admin override flags (e.g. late entry, fee waived). Audit in payment_events.
      { type: "boolean", key: "overrideLateEntry", default: false },
      { type: "boolean", key: "overrideFeeWaived", default: false },
      { type: "varchar", key: "overrideNote", size: 256 },
      { type: "datetime", key: "createdAt", required: true },
      // Check-in tracking at the venue gate
      { type: "boolean", key: "checkedIn", default: false },
      { type: "datetime", key: "checkedInAt" },
      { type: "varchar", key: "checkedInBy", size: 64 },
      // Teams are on hold. Reserved so a future `teams` table can link rows. Nullable.
      { type: "varchar", key: "teamId", size: 64 },
    ],
    indexes: [
      { key: "user_unique", type: "unique", columns: ["userId"] },
      { key: "college_status", type: "key", columns: ["collegeId", "status"] },
    ],
    notes:
      "gender, phone and email are personal data: shown only to the participant, their college POCs and admins.",
  },
  {
    id: TABLES.events,
    name: "Events",
    // Hidden by default (admins only). Page visibility widens read, see src/lib/visibility.ts.
    permissions: [Permission.read(admins), ...adminWrite],
    visibilityManaged: true,
    rowSecurity: false,
    columns: [
      { type: "enum", key: "sport", elements: SPORT_EVENT_IDS, required: true },
      { type: "integer", key: "day", required: true, min: 25, max: 27 },
      { type: "datetime", key: "start", required: true },
      { type: "datetime", key: "end" },
      { type: "varchar", key: "venueId", size: 64 },
      { type: "varchar", key: "title", size: 128 },
      { type: "enum", key: "status", elements: EVENT_STATUS, default: "scheduled" },
      // Head-to-head fixtures only. Leave empty for heats, Chess boards, etc.
      { type: "varchar", key: "homeCollegeId", size: 64 },
      { type: "varchar", key: "awayCollegeId", size: 64 },
      { type: "integer", key: "homeScore", min: 0 },
      { type: "integer", key: "awayScore", min: 0 },
      { type: "varchar", key: "round", size: 64 },
      { type: "varchar", key: "progress", size: 64 },
    ],
    indexes: [
      { key: "day_start", type: "key", columns: ["day", "start"] },
      { key: "sport", type: "key", columns: ["sport"] },
    ],
  },
  {
    id: TABLES.venues,
    name: "Venues",
    // Hidden by default (admins only). Page visibility widens read, see src/lib/visibility.ts.
    permissions: [Permission.read(admins), ...adminWrite],
    visibilityManaged: true,
    rowSecurity: false,
    columns: [
      { type: "varchar", key: "name", size: 128, required: true },
      { type: "varchar", key: "category", size: 64, required: true },
      { type: "varchar", key: "sport", size: 64 },
      // Position on the Khelgaon map, as 0..100 percentages of the map image.
      { type: "float", key: "mapX", min: 0, max: 100 },
      { type: "float", key: "mapY", min: 0, max: 100 },
      { type: "varchar", key: "slug", size: 64, required: true },
      // Optional directions link (Google Maps etc.). Provided by the committee.
      { type: "varchar", key: "mapsUrl", size: 512 },
    ],
    indexes: [{ key: "slug_unique", type: "unique", columns: ["slug"] }],
  },
  {
    id: TABLES.results,
    name: "Results",
    // Collection read stays admins only. A published row also gets read for the
    // roles the Medals page level allows (resultPermissions); unpublished rows never do.
    permissions: [Permission.read(admins), ...adminWrite],
    visibilityManaged: true,
    rowSecurity: true,
    columns: [
      { type: "varchar", key: "eventId", size: 64, required: true },
      { type: "varchar", key: "collegeId", size: 64, required: true },
      { type: "enum", key: "medal", elements: MEDALS, required: true },
      { type: "boolean", key: "published", default: false },
    ],
    indexes: [
      // One gold, one silver, one bronze per event...
      { key: "event_medal_unique", type: "unique", columns: ["eventId", "medal"] },
      // ...and a college gets at most one medal per event.
      { key: "event_college_unique", type: "unique", columns: ["eventId", "collegeId"] },
      { key: "published", type: "key", columns: ["published"] },
    ],
  },
  {
    id: TABLES.payments,
    name: "Payments",
    permissions: [Permission.read(admins), ...adminWrite],
    rowSecurity: true,
    columns: [
      { type: "varchar", key: "registrationId", size: 64, required: true },
      { type: "enum", key: "mode", elements: PAYMENT_MODES, required: true },
      { type: "float", key: "amount", required: true, min: 0 },
      // UPI transaction reference submitted by the participant (manual UPI).
      { type: "varchar", key: "utr", size: 32 },
      { type: "enum", key: "status", elements: PAYMENT_STATUS, default: "pending" },
      { type: "boolean", key: "flaggedDuplicate", default: false },
      { type: "varchar", key: "rejectionReason", size: 256 },
      { type: "datetime", key: "submittedAt" },
      { type: "datetime", key: "reviewedAt" },
      { type: "varchar", key: "reviewedBy", size: 64 },
      // Razorpay IDs only (deprecated path). Never card, bank or VPA details.
      { type: "varchar", key: "razorpayOrderId", size: 64 },
      { type: "varchar", key: "razorpayPaymentId", size: 64 },
      // SBI ePay Aggregator-Hosted IDs only. Never card, bank or VPA details.
      { type: "varchar", key: "sbiOrderNo", size: 100 },
      { type: "varchar", key: "sbiRefId", size: 64 },
    ],
    indexes: [
      // Unique UTR blocks double-claims. Null UTRs (gateway rows) do not collide.
      { key: "utr_unique", type: "unique", columns: ["utr"] },
      { key: "registration", type: "key", columns: ["registrationId"] },
      { key: "rzp_order", type: "key", columns: ["razorpayOrderId"] },
      { key: "sbi_order", type: "unique", columns: ["sbiOrderNo"] },
      { key: "sbi_ref", type: "key", columns: ["sbiRefId"] },
    ],
  },
  {
    id: TABLES.paymentEvents,
    name: "Payment events",
    // Audit log. Written only by Functions with the API key. No PII.
    permissions: [Permission.read(admins)],
    rowSecurity: false,
    columns: [
      { type: "varchar", key: "actor", size: 64, required: true },
      { type: "varchar", key: "action", size: 64, required: true },
      { type: "varchar", key: "paymentRef", size: 64, required: true },
      { type: "datetime", key: "at", required: true },
    ],
    indexes: [
      { key: "payment_ref", type: "key", columns: ["paymentRef"] },
      { key: "at", type: "key", columns: ["at"] },
    ],
  },
  {
    id: TABLES.settings,
    name: "Settings",
    // Signed-in users read the payment settings to see where to pay. Row security is on so
    // the `visibility` row can carry read(any) (it holds no data) while `payment` stays users-only.
    permissions: [Permission.read(Role.users()), Permission.update(admins)],
    rowSecurity: true,
    columns: [
      { type: "enum", key: "activeMode", elements: PAYMENT_MODES, default: "sbi_epay" },
      { type: "varchar", key: "upiId", size: 128 },
      { type: "varchar", key: "payeeName", size: 128 },
      { type: "float", key: "amount", min: 0, default: 942.82 },
      // Deprecated gateway switch (kept for schema; runtime ignores it).
      { type: "boolean", key: "razorpayEnabled", default: false },
      // Primary gateway switch for SBI ePay.
      { type: "boolean", key: "sbiEpayEnabled", default: true },
      // Participant-facing help under the Dashboard pay card.
      { type: "varchar", key: "instructions", size: 512 },
      // Optional UPI `tn` embedded in the pay QR / deep link (deprecated path).
      { type: "varchar", key: "upiNote", size: 80 },
      // Row `visibility`: who may see each page. hidden | staff | participants | public.
      { type: "varchar", key: "venues", size: 16 },
      { type: "varchar", key: "timeline", size: 16 },
      { type: "varchar", key: "medals", size: 16 },
    ],
    indexes: [],
  },
];
