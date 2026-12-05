/**
 * Registration input rules, shared by the browser form and the
 * create-registration Function so both validate the same way.
 * No Appwrite imports here: it stays pure so it can be unit tested.
 */
import { COLLEGES } from "@/data/colleges";
import { CONSENT_VERSION } from "@/data/consent";
import { SPORT_EVENT_IDS } from "@/data/sports";

export const GENDER_VALUES = ["male", "female", "other"] as const;
export type GenderValue = (typeof GENDER_VALUES)[number];

export interface RegistrationInput {
  collegeId: string;
  gender: GenderValue;
  sports: string[];
  consentProcessing: boolean;
  consentPublish: boolean;
  consentMarketing: boolean;
  consentVersion: string;
}

export type ValidationResult = { ok: true; value: RegistrationInput } | { ok: false; error: string };

export function validateRegistrationInput(raw: unknown): ValidationResult {
  if (typeof raw !== "object" || raw === null) return { ok: false, error: "invalid_body" };
  const r = raw as Record<string, unknown>;
  if (typeof r.collegeId !== "string" || !COLLEGES.some((c) => c.slug === r.collegeId)) {
    return { ok: false, error: "invalid_college" };
  }
  if (typeof r.gender !== "string" || !GENDER_VALUES.includes(r.gender as GenderValue)) {
    return { ok: false, error: "invalid_gender" };
  }
  if (!Array.isArray(r.sports) || r.sports.length === 0) return { ok: false, error: "no_sports" };
  const sports = [...new Set(r.sports)];
  if (!sports.every((s): s is string => typeof s === "string" && (SPORT_EVENT_IDS as string[]).includes(s))) {
    return { ok: false, error: "invalid_sport" };
  }
  if (r.consentProcessing !== true) return { ok: false, error: "consent_required" };
  if (r.consentVersion !== CONSENT_VERSION) return { ok: false, error: "stale_consent_version" };
  return {
    ok: true,
    value: {
      collegeId: r.collegeId,
      gender: r.gender as GenderValue,
      sports,
      consentProcessing: true,
      consentPublish: r.consentPublish === true,
      consentMarketing: r.consentMarketing === true,
      consentVersion: CONSENT_VERSION,
    },
  };
}
