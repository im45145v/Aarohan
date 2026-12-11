"use client";

import { publicConfig } from "@/config/env";
import type { PaymentSettings } from "./types";
import { getAppwrite } from "./client";
import { SET_PAYMENT_FUNCTION_ID } from "./ids";
import {
  validatePaymentSettingsInput,
  type PaymentSettingsInput,
} from "@/lib/payment-settings";

export class PaymentSettingsError extends Error {
  constructor(
    public code: string,
    public field?: string,
  ) {
    super(code);
  }
}

/**
 * Saves UPI / fee settings through the admin-only set-payment Function.
 * Dev mock mode updates nothing on the network (caller keeps local draft).
 */
export async function savePaymentSettings(input: PaymentSettingsInput): Promise<PaymentSettings> {
  const parsed = validatePaymentSettingsInput(input);
  if (!parsed.ok) throw new PaymentSettingsError(parsed.error, parsed.field);

  if (publicConfig.dev.mockAuth) return parsed.value;

  const aw = getAppwrite();
  if (!aw) throw new PaymentSettingsError("not_configured");

  const exec = await aw.functions.createExecution({
    functionId: SET_PAYMENT_FUNCTION_ID,
    body: JSON.stringify(parsed.value),
    async: false,
  });

  let body: { ok?: boolean; error?: string; field?: string; settings?: PaymentSettings } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON */
  }

  if (exec.responseStatusCode >= 400 || !body.ok) {
    throw new PaymentSettingsError(body.error ?? "server_error", body.field);
  }

  return body.settings ?? parsed.value;
}

export function paymentSettingsErrorMessage(e: unknown): string {
  if (e instanceof PaymentSettingsError) {
    const messages: Record<string, string> = {
      unauthenticated: "Your session ended. Sign in again.",
      forbidden: "Only admins can change payment settings.",
      upi_required: "Enter a UPI ID.",
      invalid_upi: "Enter a valid UPI ID (for example name@bank).",
      payee_required: "Enter the payee name.",
      payee_too_long: "Payee name is too long.",
      invalid_amount: "Enter a fee greater than zero.",
      amount_too_large: "That fee is too large.",
      instructions_too_long: "Instructions are too long (512 characters max).",
      upi_note_too_long: "UPI note is too long (80 characters max).",
      razorpay_disabled: "Turn on Razorpay before selecting that mode.",
      razorpay_deprecated: "Razorpay is deprecated. SBI ePay is the live gateway.",
      mode_deprecated: "That payment mode is deprecated. SBI ePay is the only live mode.",
      mode_unavailable: "That payment mode is not available.",
      sbi_epay_disabled: "Turn on SBI ePay before selecting that mode.",
      not_configured: "The system is not configured yet.",
      invalid_body: "Could not save those settings.",
    };
    return messages[e.code] ?? "Couldn't save payment settings. Try again.";
  }
  return "Could not reach the server. Check your connection and try again.";
}
