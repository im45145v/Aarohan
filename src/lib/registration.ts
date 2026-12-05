/**
 * Registration input rules, shared by the browser form and the
 * create-registration Function so both validate the same way.
 * No Appwrite imports here: it stays pure so it can be unit tested.
 */
import { COLLEGES } from "@/data/colleges";
import { SPORT_EVENT_IDS, isSportAllowed } from "@/data/sports";

export const GENDER_VALUES = ["male", "female"] as const;
export type GenderValue = (typeof GENDER_VALUES)[number];

export interface RegistrationInput {
  name: string;
  rollNo: string;
  /** 10-digit Indian mobile number, digits only. */
  phone: string;
  email: string;
  collegeId: string;
  gender: GenderValue;
  sports: string[];
}

export type ValidationResult =
  { ok: true; value: RegistrationInput } | { ok: false; error: string; field: string };

const ROLL_NO = /^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,31}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accepts 10 digits starting 6-9, with an optional +91, 91 or 0 prefix and spaces or dashes. Returns the 10 digits. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[\s-]/g, "");
  if (d.startsWith("+91")) d = d.slice(3);
  else if (/^91\d{10}$/.test(d)) d = d.slice(2);
  else if (/^0\d{10}$/.test(d)) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** A participant can correct a registration until a POC approves it. Saving a rejection sends it back to pending. */
export function canUpdateRegistration(status: unknown): boolean {
  return status === "pending" || status === "rejected";
}

export function validateRegistrationInput(raw: unknown): ValidationResult {
  if (typeof raw !== "object" || raw === null) return { ok: false, error: "invalid_body", field: "body" };
  const r = raw as Record<string, unknown>;

  const name = str(r.name);
  if (name.length < 2 || name.length > 100) return { ok: false, error: "invalid_name", field: "name" };

  const rollNo = str(r.rollNo);
  if (!ROLL_NO.test(rollNo)) return { ok: false, error: "invalid_roll_no", field: "rollNo" };

  const phone = normalizePhone(str(r.phone));
  if (!phone) return { ok: false, error: "invalid_phone", field: "phone" };

  const email = str(r.email).toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, error: "invalid_email", field: "email" };

  if (typeof r.collegeId !== "string" || !COLLEGES.some((c) => c.slug === r.collegeId)) {
    return { ok: false, error: "invalid_college", field: "collegeId" };
  }
  if (typeof r.gender !== "string" || !GENDER_VALUES.includes(r.gender as GenderValue)) {
    return { ok: false, error: "invalid_gender", field: "gender" };
  }
  const gender = r.gender as GenderValue;

  if (!Array.isArray(r.sports) || r.sports.length === 0)
    return { ok: false, error: "no_sports", field: "sports" };
  const sports = [...new Set(r.sports)];
  if (!sports.every((s): s is string => typeof s === "string" && (SPORT_EVENT_IDS as string[]).includes(s))) {
    return { ok: false, error: "invalid_sport", field: "sports" };
  }
  if (!sports.every((s) => isSportAllowed(s, gender))) {
    return { ok: false, error: "sport_not_allowed_for_gender", field: "sports" };
  }

  return { ok: true, value: { name, rollNo, phone, email, collegeId: r.collegeId, gender, sports } };
}
