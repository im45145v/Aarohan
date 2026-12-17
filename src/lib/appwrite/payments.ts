"use client";

import { publicConfig } from "@/config/env";
import { isSafeGatewayRequest, type GatewayRequest } from "@/lib/gateway-request";
import { getAppwrite } from "./client";
import { BANK_PAY_START_FUNCTION_ID, REVIEW_PAYMENT_FUNCTION_ID, SUBMIT_UTR_FUNCTION_ID } from "./ids";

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

/**
 * Starts an online payment through the bank-pay-start Function using the browser session
 * (so Appwrite injects x-appwrite-user-id). Returns the request to send the user to the bank.
 */
export async function startBankPayment(registrationId: string): Promise<GatewayRequest> {
  const aw = getAppwrite();
  if (!aw) throw new PaymentActionError("not_configured");

  const exec = await aw.functions.createExecution({
    functionId: BANK_PAY_START_FUNCTION_ID,
    body: JSON.stringify({ registrationId }),
    async: false,
  });

  let body: { ok?: boolean; error?: string; request?: unknown } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON */
  }

  if (exec.responseStatusCode >= 400 || !body.ok) {
    throw new PaymentActionError(body.error ?? "server_error");
  }
  if (!isSafeGatewayRequest(body.request)) throw new PaymentActionError("server_error");
  return body.request;
}

export type { GatewayRequest };

/** Sends the browser to the bank: a redirect for GET, an auto-submitted hidden form for POST. */
export function goToBank(request: GatewayRequest): void {
  if (request.method === "GET") {
    const url = new URL(request.action);
    for (const [k, v] of Object.entries(request.fields)) url.searchParams.set(k, v);
    window.location.assign(url.toString());
    return;
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = request.action;
  for (const [k, v] of Object.entries(request.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = k;
    input.value = v;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export function paymentActionErrorMessage(e: unknown): string {
  if (e instanceof PaymentActionError) {
    const messages: Record<string, string> = {
      unauthenticated: "Your session ended. Sign in again.",
      not_owner: "You can only submit a UTR for your own registration.",
      not_admin: "Only admins can review payments.",
      invalid_utr_format: "UTR must be exactly 12 digits.",
      duplicate_utr:
        "That UTR is already used on another registration. Double-check the reference or contact the committee.",
      missing_fields: "Missing required fields.",
      reason_required: "A rejection reason is required.",
      not_configured: "The system is not configured yet.",
      mode_disabled: "Online payment is not open yet. Check back soon.",
      already_paid: "This registration is already paid.",
      payment_under_review: "Your UTR is already being reviewed by an admin.",
      gateway_not_configured: "Online payment is not available yet. Try again later.",
    };
    return messages[e.code] ?? "Could not update the payment. Try again.";
  }
  return "Could not reach the server. Check your connection and try again.";
}
