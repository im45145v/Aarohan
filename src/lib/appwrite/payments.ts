"use client";

import { publicConfig } from "@/config/env";
import { getAppwrite } from "./client";
import { REVIEW_PAYMENT_FUNCTION_ID, SUBMIT_UTR_FUNCTION_ID } from "./ids";

export class PaymentActionError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/**
 * Submits a UTR through the submit-utr Function using the browser session
 * (so Appwrite injects x-appwrite-user-id). Do not call this from a Next.js
 * route handler — that has no Appwrite session.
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
      not_owner: "You can only submit a UTR for your own registration.",
      not_admin: "Only admins can review payments.",
      invalid_utr_format: "UTR must be exactly 12 digits.",
      duplicate_utr: "That UTR is already used on another registration. Double-check the reference or contact the committee.",
      missing_fields: "Missing required fields.",
      reason_required: "A rejection reason is required.",
      not_configured: "The system is not configured yet.",
    };
    return messages[e.code] ?? "Could not update the payment. Try again.";
  }
  return "Could not reach the server. Check your connection and try again.";
}
