/**
 * Pure helpers for settings/payment validation. Used by the admin UI, the
 * set-payment Function, and unit tests.
 */
import {
  DEFAULT_PAYMENT_MODE,
  isActivePaymentMode,
  isDeprecatedPaymentMode,
  PAYMENT_MODES,
  type PaymentMode,
} from "@/lib/appwrite/ids";
import type { PaymentSettings } from "@/lib/appwrite/types";

/** Basic VPA shape: local-part @ handle, no spaces. */
const UPI_ID_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9][a-zA-Z0-9.-]{1,63}$/;

export type PaymentSettingsInput = {
  upiId: string;
  payeeName: string;
  amount: number;
  activeMode?: string;
  razorpayEnabled?: boolean;
  sbiEpayEnabled?: boolean;
  /** Shown under the participant pay card. */
  instructions?: string | null;
  /** Optional UPI `tn` (transaction note) embedded in the pay QR / deep link. */
  upiNote?: string | null;
};

export type PaymentSettingsValidation =
  | { ok: true; value: PaymentSettings }
  | { ok: false; error: string; field?: string };

export function isPaymentMode(value: unknown): value is PaymentMode {
  return typeof value === "string" && (PAYMENT_MODES as readonly string[]).includes(value);
}

export function isValidUpiId(upiId: string): boolean {
  return UPI_ID_PATTERN.test(upiId.trim());
}

/**
 * Validates admin edits to settings/payment.
 * Live mode is SBI ePay only; manual UPI / Razorpay / email_gateway stay in the
 * schema but cannot be activated until ACTIVE_PAYMENT_MODES is widened again.
 */
export function validatePaymentSettingsInput(raw: unknown): PaymentSettingsValidation {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "invalid_body" };
  }
  const body = raw as Record<string, unknown>;

  const upiId = typeof body.upiId === "string" ? body.upiId.trim() : "";
  const payeeName = typeof body.payeeName === "string" ? body.payeeName.trim() : "";
  const instructions =
    typeof body.instructions === "string" ? body.instructions.trim() : body.instructions === null ? "" : "";
  const upiNote = typeof body.upiNote === "string" ? body.upiNote.trim() : body.upiNote === null ? "" : "";
  const amountRaw = body.amount;
  const amount =
    typeof amountRaw === "number"
      ? amountRaw
      : typeof amountRaw === "string" && amountRaw.trim() !== ""
        ? Number(amountRaw)
        : NaN;

  const requestedMode = isPaymentMode(body.activeMode) ? body.activeMode : DEFAULT_PAYMENT_MODE;
  const razorpayEnabled = body.razorpayEnabled === true;
  // Default on when omitted so seeds / older clients stay on SBI.
  const sbiEpayEnabled = body.sbiEpayEnabled !== false;

  if (!payeeName) return { ok: false, error: "payee_required", field: "payeeName" };
  if (payeeName.length > 128) return { ok: false, error: "payee_too_long", field: "payeeName" };

  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: "invalid_amount", field: "amount" };
  }
  if (amount > 1_000_000) return { ok: false, error: "amount_too_large", field: "amount" };

  if (instructions.length > 512) {
    return { ok: false, error: "instructions_too_long", field: "instructions" };
  }
  if (upiNote.length > 80) {
    return { ok: false, error: "upi_note_too_long", field: "upiNote" };
  }

  if (upiId && !isValidUpiId(upiId)) {
    return { ok: false, error: "invalid_upi", field: "upiId" };
  }

  if (isDeprecatedPaymentMode(requestedMode)) {
    return { ok: false, error: "mode_deprecated", field: "activeMode" };
  }
  if (!isActivePaymentMode(requestedMode)) {
    return { ok: false, error: "mode_unavailable", field: "activeMode" };
  }

  if (requestedMode === "sbi_epay" && !sbiEpayEnabled) {
    return { ok: false, error: "sbi_epay_disabled", field: "sbiEpayEnabled" };
  }

  // Hard-block re-enabling Razorpay while it is deprecated.
  if (razorpayEnabled) {
    return { ok: false, error: "razorpay_deprecated", field: "razorpayEnabled" };
  }

  return {
    ok: true,
    value: {
      activeMode: requestedMode,
      upiId: upiId || null,
      payeeName,
      amount,
      razorpayEnabled: false,
      sbiEpayEnabled,
      instructions: instructions || null,
      upiNote: upiNote || null,
    },
  };
}
