/**
 * Registration input rules, shared by the browser form and the
 * create-registration Function so both validate the same way.
 * No Appwrite imports here: it stays pure so it can be unit tested.
 */
import { COLLEGES } from "@/data/colleges";
import { SPORT_EVENT_IDS, isSportAllowed } from "@/data/sports";

export const GENDER_VALUES = ["male", "female"] as const;
export type GenderValue = (typeof GENDER_VALUES)[number];

export const REGISTRATION_FIELDS = [
  "name",
  "rollNo",
  "phone",
  "email",
  "collegeId",
  "gender",
  "sports",
] as const;
export type RegistrationField = (typeof REGISTRATION_FIELDS)[number];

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

export type ValidationErrorCode =
  | "invalid_body"
  | "invalid_name"
  | "invalid_roll_no"
  | "invalid_phone"
  | "invalid_email"
  | "invalid_college"
  | "invalid_gender"
  | "no_sports"
  | "invalid_sport"
  | "sport_not_allowed_for_gender";

export type ValidationResult =
  | { ok: true; value: RegistrationInput }
  | { ok: false; error: ValidationErrorCode; field: RegistrationField | "body" };

/** User-facing copy for validation codes (form + Function response mapping). */
export const VALIDATION_MESSAGES: Record<ValidationErrorCode, string> = {
  invalid_body: "That registration payload was not valid.",
  invalid_name: "Enter your full name (letters only, 2–100 characters).",
  invalid_roll_no: "Enter a valid roll number (letters, numbers, space, . _ / -).",
  invalid_phone: "Enter a valid 10-digit Indian mobile number.",
  invalid_email: "Enter a valid email address.",
  invalid_college: "Choose your IIM.",
  invalid_gender: "Choose Male or Female.",
  no_sports: "Pick at least one sport.",
  invalid_sport: "One of the selected events is not on the fest list.",
  sport_not_allowed_for_gender:
    "One of the selected events isn't open to your category. Untick it and try again.",
};

const NAME_MAX = 100;
const ROLL_MAX = 32;
const PHONE_INPUT_MAX = 20;
const EMAIL_MAX = 254;
const SPORTS_MAX = SPORT_EVENT_IDS.length;

/** Letters (incl. accents), spaces, apostrophe, hyphen, period — no digits or markup. */
const NAME_OK = /^[\p{L}][\p{L}\s'.-]{0,98}[\p{L}.]$|^[\p{L}]{2}$/u;
const ROLL_NO = /^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,31}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Digits, spaces, dashes; optional leading + for country code. */
const PHONE_ALLOWED = /^\+?[\d\s-]*$/;
const CONTROL_OR_NUL = /[\u0000-\u001F\u007F]/;

export type PhoneLiveIssue =
  | "empty"
  | "invalid_chars"
  | "too_long"
  | "bad_start"
  | "incomplete"
  | "ok";

export interface PhoneLiveState {
  issue: PhoneLiveIssue;
  /** Digits of the national number so far (after stripping +91 / 91 / 0). */
  nationalDigits: string;
  message: string | null;
}

/** Strip control characters that should never appear in form text. */
export function scrubText(raw: string): string {
  return raw.replace(CONTROL_OR_NUL, "");
}

function str(v: unknown): string {
  return typeof v === "string" ? scrubText(v).trim() : "";
}

/** Digits only from a phone-ish string (for counting / prefix logic). */
export function phoneDigitsOnly(raw: string): string {
  return scrubText(raw).replace(/\D/g, "");
}

/**
 * Strip optional +91 / 91 / 0 prefix from a digit string.
 * Used by both live inspection and final normalize.
 */
export function nationalPhoneDigits(digits: string): string {
  if (digits.startsWith("91") && digits.length >= 12) return digits.slice(2);
  if (digits.startsWith("0") && digits.length >= 11) return digits.slice(1);
  return digits;
}

/** Accepts 10 digits starting 6-9, with an optional +91, 91 or 0 prefix and spaces or dashes. */
export function normalizePhone(raw: string): string | null {
  const cleaned = scrubText(raw).trim();
  if (!cleaned || !PHONE_ALLOWED.test(cleaned)) return null;
  const national = nationalPhoneDigits(phoneDigitsOnly(cleaned));
  return /^[6-9]\d{9}$/.test(national) ? national : null;
}

/**
 * Live phone feedback for the form. Warns as soon as the user types letters or
 * other junk; stays quiet for incomplete-but-plausible prefixes until blur/submit.
 */
export function inspectPhoneInput(raw: string, opts?: { requireComplete?: boolean }): PhoneLiveState {
  const cleaned = scrubText(raw);
  if (!cleaned.trim()) {
    return {
      issue: "empty",
      nationalDigits: "",
      message: opts?.requireComplete ? VALIDATION_MESSAGES.invalid_phone : null,
    };
  }

  if (!PHONE_ALLOWED.test(cleaned)) {
    return {
      issue: "invalid_chars",
      nationalDigits: "",
      message: "Use digits only — spaces, dashes, or +91 are fine.",
    };
  }

  const digits = phoneDigitsOnly(cleaned);
  // With a leading +, only +91… is accepted (country code 91).
  if (cleaned.trimStart().startsWith("+") && !digits.startsWith("91")) {
    return {
      issue: "bad_start",
      nationalDigits: "",
      message: "Use an Indian mobile number (+91 or 10 digits).",
    };
  }

  const national = nationalPhoneDigits(digits);

  if (national.length > 10) {
    return {
      issue: "too_long",
      nationalDigits: national,
      message: "That looks too long — use a 10-digit mobile number.",
    };
  }

  if (national.length >= 1 && !/^[6-9]/.test(national)) {
    return {
      issue: "bad_start",
      nationalDigits: national,
      message: "Indian mobiles start with 6, 7, 8 or 9.",
    };
  }

  if (national.length === 10 && /^[6-9]\d{9}$/.test(national)) {
    return { issue: "ok", nationalDigits: national, message: null };
  }

  return {
    issue: "incomplete",
    nationalDigits: national,
    message: opts?.requireComplete
      ? VALIDATION_MESSAGES.invalid_phone
      : national.length > 0
        ? `${national.length}/10 digits`
        : null,
  };
}

export function phoneFieldMessage(raw: string, opts: { touched: boolean; submitAttempted: boolean }): string | null {
  const requireComplete = opts.submitAttempted || opts.touched;
  const state = inspectPhoneInput(raw, { requireComplete });
  if (state.issue === "invalid_chars" || state.issue === "too_long" || state.issue === "bad_start") {
    return state.message;
  }
  if (requireComplete && (state.issue === "empty" || state.issue === "incomplete")) {
    return VALIDATION_MESSAGES.invalid_phone;
  }
  // Soft progress hint while typing incomplete-but-ok digits (not an error).
  return null;
}

export function nameFieldMessage(raw: string): string | null {
  const name = scrubText(raw).trim();
  if (!name) return VALIDATION_MESSAGES.invalid_name;
  if (name.length < 2 || name.length > NAME_MAX) return VALIDATION_MESSAGES.invalid_name;
  if (CONTROL_OR_NUL.test(raw) || /[<>]/.test(name) || !NAME_OK.test(name)) {
    return "Use your real name — letters, spaces, apostrophes or hyphens only.";
  }
  return null;
}

export function rollNoFieldMessage(raw: string): string | null {
  const rollNo = scrubText(raw).trim();
  if (!rollNo || rollNo.length > ROLL_MAX || !ROLL_NO.test(rollNo)) {
    return VALIDATION_MESSAGES.invalid_roll_no;
  }
  return null;
}

export function collegeFieldMessage(collegeId: string): string | null {
  if (!collegeId || !COLLEGES.some((c) => c.slug === collegeId)) {
    return VALIDATION_MESSAGES.invalid_college;
  }
  return null;
}

export function genderFieldMessage(gender: string): string | null {
  if (!GENDER_VALUES.includes(gender as GenderValue)) return VALIDATION_MESSAGES.invalid_gender;
  return null;
}

export function sportsFieldMessage(sports: string[], gender: GenderValue | ""): string | null {
  if (!Array.isArray(sports) || sports.length === 0) return VALIDATION_MESSAGES.no_sports;
  if (sports.length > SPORTS_MAX) return VALIDATION_MESSAGES.invalid_sport;
  if (!sports.every((s): s is string => typeof s === "string" && (SPORT_EVENT_IDS as string[]).includes(s))) {
    return VALIDATION_MESSAGES.invalid_sport;
  }
  if (gender && !sports.every((s) => isSportAllowed(s, gender))) {
    return VALIDATION_MESSAGES.sport_not_allowed_for_gender;
  }
  return null;
}

/** Cap free-text fields so oversized pastes cannot bloat the request. */
export function clampRegistrationDraft(draft: {
  name: string;
  rollNo: string;
  phone: string;
  collegeId: string;
  gender: GenderValue | "";
  sports: string[];
}): {
  name: string;
  rollNo: string;
  phone: string;
  collegeId: string;
  gender: GenderValue | "";
  sports: string[];
} {
  const collegeOk = COLLEGES.some((c) => c.slug === draft.collegeId);
  const genderOk = GENDER_VALUES.includes(draft.gender as GenderValue);
  const sports = [...new Set(draft.sports)]
    .filter((s): s is string => typeof s === "string" && (SPORT_EVENT_IDS as string[]).includes(s))
    .slice(0, SPORTS_MAX);

  return {
    name: scrubText(draft.name).slice(0, NAME_MAX),
    rollNo: scrubText(draft.rollNo).slice(0, ROLL_MAX),
    phone: scrubText(draft.phone).slice(0, PHONE_INPUT_MAX),
    collegeId: collegeOk ? draft.collegeId : "",
    gender: genderOk ? (draft.gender as GenderValue) : "",
    sports,
  };
}

/** A participant can correct a registration until a POC approves it. Saving a rejection sends it back to pending. */
export function canUpdateRegistration(status: unknown): boolean {
  return status === "pending" || status === "rejected";
}

export function validateRegistrationInput(raw: unknown): ValidationResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: "invalid_body", field: "body" };
  }
  const r = raw as Record<string, unknown>;

  // Reject control characters in free-text fields before any normalisation.
  for (const key of ["name", "rollNo", "phone", "email"] as const) {
    if (typeof r[key] === "string" && CONTROL_OR_NUL.test(r[key])) {
      return {
        ok: false,
        error:
          key === "name"
            ? "invalid_name"
            : key === "rollNo"
              ? "invalid_roll_no"
              : key === "phone"
                ? "invalid_phone"
                : "invalid_email",
        field: key,
      };
    }
  }

  const name = str(r.name);
  if (name.length < 2 || name.length > NAME_MAX || /[<>]/.test(name) || !NAME_OK.test(name)) {
    return { ok: false, error: "invalid_name", field: "name" };
  }

  const rollNo = str(r.rollNo);
  if (!ROLL_NO.test(rollNo)) return { ok: false, error: "invalid_roll_no", field: "rollNo" };

  const phone = normalizePhone(str(r.phone));
  if (!phone) return { ok: false, error: "invalid_phone", field: "phone" };

  const email = str(r.email).toLowerCase();
  if (email.length > EMAIL_MAX || !EMAIL.test(email)) {
    return { ok: false, error: "invalid_email", field: "email" };
  }

  if (typeof r.collegeId !== "string" || !COLLEGES.some((c) => c.slug === r.collegeId)) {
    return { ok: false, error: "invalid_college", field: "collegeId" };
  }
  if (typeof r.gender !== "string" || !GENDER_VALUES.includes(r.gender as GenderValue)) {
    return { ok: false, error: "invalid_gender", field: "gender" };
  }
  const gender = r.gender as GenderValue;

  if (!Array.isArray(r.sports) || r.sports.length === 0) {
    return { ok: false, error: "no_sports", field: "sports" };
  }
  if (r.sports.length > SPORTS_MAX) return { ok: false, error: "invalid_sport", field: "sports" };
  const sports = [...new Set(r.sports)];
  if (!sports.every((s): s is string => typeof s === "string" && (SPORT_EVENT_IDS as string[]).includes(s))) {
    return { ok: false, error: "invalid_sport", field: "sports" };
  }
  if (!sports.every((s) => isSportAllowed(s, gender))) {
    return { ok: false, error: "sport_not_allowed_for_gender", field: "sports" };
  }

  return {
    ok: true,
    value: { name, rollNo, phone, email, collegeId: r.collegeId, gender, sports },
  };
}
