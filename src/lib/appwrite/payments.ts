"use client";

import { publicConfig } from "@/config/env";
import { getAppwrite } from "./client";
import {
  REVIEW_PAYMENT_FUNCTION_ID,
  SBI_EPAY_INITIATE_FUNCTION_ID,
  SUBMIT_UTR_FUNCTION_ID,
} from "./ids";

export class PaymentActionError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

export type SbiEpayFormFields = {
  action: string;
  EncryptTrans: string;
  merchIdVal: string;
  MultiAccountInstructionDtls?: string;
};

/**
 * Starts SBI ePay checkout through the sbi-epay-initiate Function (browser
 * session). Returns opaque form fields to auto-POST to SBI — never decrypts.
 */
export async function initiateSbiEpay(
  registrationId: string,
): Promise<{ paymentId: string; amount: number; form: SbiEpayFormFields }> {
  if (publicConfig.dev.mockAuth) {
    await new Promise((r) => setTimeout(r, 200));
    return {
      paymentId: "mock-sbi-payment",
      amount: publicConfig.feeInr,
      form: {
        action: "/dashboard?payment=success",
        EncryptTrans: "mock",
        merchIdVal: "mock",
      },
    };
  }

  const aw = getAppwrite();
  if (!aw) throw new PaymentActionError("not_configured");

  const exec = await aw.functions.createExecution({
    functionId: SBI_EPAY_INITIATE_FUNCTION_ID,
    body: JSON.stringify({ registrationId }),
    async: false,
  });

  let body: {
    ok?: boolean;
    error?: string;
    paymentId?: string;
    amount?: number;
    form?: SbiEpayFormFields;
  } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON */
  }

  if (exec.responseStatusCode >= 400 || !body.ok || !body.form || !body.paymentId) {
    throw new PaymentActionError(body.error ?? "server_error");
  }

  return { paymentId: body.paymentId, amount: body.amount ?? 0, form: body.form };
}

/** Auto-submit a browser form POST to the SBI Aggregator Hosted URL. */
export function submitSbiEpayForm(form: SbiEpayFormFields): void {
  if (publicConfig.dev.mockAuth) {
    window.location.assign(form.action);
    return;
  }
  const el = document.createElement("form");
  el.method = "POST";
  el.action = form.action;
  el.acceptCharset = "UTF-8";
  el.style.display = "none";

  const fields: Record<string, string> = {
    EncryptTrans: form.EncryptTrans,
    merchIdVal: form.merchIdVal,
  };
  if (form.MultiAccountInstructionDtls) {
    fields.MultiAccountInstructionDtls = form.MultiAccountInstructionDtls;
  }

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    el.appendChild(input);
  }
  document.body.appendChild(el);
  el.submit();
}

/**
 * Submits a UTR through the submit-utr Function (deprecated while SBI ePay is live).
 */
export async function submitUtr(
  registrationId: string,
  utr: string,
): Promise<{ paymentId?: string; isDuplicate?: boolean }> {
  if (publicConfig.dev.mockAuth) {
    await new Promise((r) => setTimeout(r, 200));
    return { paymentId: "mock-payment", isDuplicate: false };
  }

  const aw = getAppwrite();
  if (!aw) throw new PaymentActionError("not_configured");

  const exec = await aw.functions.createExecution({
    functionId: SUBMIT_UTR_FUNCTION_ID,
    body: JSON.stringify({ registrationId, utr }),
    async: false,
  });

  let body: { ok?: boolean; error?: string; paymentId?: string; isDuplicate?: boolean } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON */
  }

  if (exec.responseStatusCode >= 400 || !body.ok) {
    throw new PaymentActionError(body.error ?? "server_error");
  }

  return { paymentId: body.paymentId, isDuplicate: body.isDuplicate };
}

/**
 * Admin verify/reject through the review-payment Function, authenticated via
 * the browser session (same pattern as approve-registration).
 */
export async function reviewPayment(
  paymentId: string,
  action: "verify" | "reject",
  reason?: string,
): Promise<{ emailSent: boolean | null }> {
  if (publicConfig.dev.mockAuth) {
    await new Promise((r) => setTimeout(r, 200));
    return { emailSent: null };
  }

  const aw = getAppwrite();
  if (!aw) throw new PaymentActionError("not_configured");

  const exec = await aw.functions.createExecution({
    functionId: REVIEW_PAYMENT_FUNCTION_ID,
    body: JSON.stringify({ paymentId, action, reason }),
    async: false,
  });

  let body: { ok?: boolean; error?: string; emailSent?: unknown } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON */
  }

  if (exec.responseStatusCode >= 400 || !body.ok) {
    throw new PaymentActionError(body.error ?? "server_error");
  }

  return { emailSent: typeof body.emailSent === "boolean" ? body.emailSent : null };
}

export function paymentActionErrorMessage(e: unknown): string {
  if (e instanceof PaymentActionError) {
    const messages: Record<string, string> = {
      unauthenticated: "Your session ended. Sign in again.",
      not_owner: "You can only pay for your own registration.",
      not_admin: "Only admins can review payments.",
      invalid_utr_format: "UTR must be exactly 12 digits.",
      duplicate_utr:
        "That UTR is already used on another registration. Double-check the reference or contact the committee.",
      missing_fields: "Missing required fields.",
      reason_required: "A rejection reason is required.",
      not_configured: "The system is not configured yet.",
      mode_disabled: "Manual UPI is turned off. Use Pay with SBI ePay.",
      sbi_epay_disabled: "Online payment is not enabled yet. Try again later.",
      sbi_epay_not_configured: "Payment gateway is not configured yet.",
      registration_not_approved: "Your registration must be approved before you can pay.",
      already_paid: "This registration is already paid.",
      payment_under_review: "A payment is already under review.",
      razorpay_deprecated: "Razorpay is disabled. Use SBI ePay.",
    };
    return messages[e.code] ?? "Could not update the payment. Try again.";
  }
  return "Could not reach the server. Check your connection and try again.";
}
