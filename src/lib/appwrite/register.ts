"use client";

import { publicConfig } from "@/config/env";
import type { RegistrationInput } from "@/lib/registration";
import { getAppwrite } from "./client";
import { REGISTER_FUNCTION_ID } from "./ids";

export class RegistrationError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const MESSAGES: Record<string, string> = {
  already_registered: "You've already registered. Check your dashboard.",
  consent_required: "Please tick the box to agree to your data being processed.",
  stale_consent_version: "The privacy notice was updated. Reload the page and try again.",
  unauthenticated: "Your session ended. Sign in again.",
  no_sports: "Pick at least one sport.",
};

export function registrationMessage(e: unknown): string {
  if (e instanceof RegistrationError)
    return MESSAGES[e.code] ?? "We couldn't save your registration. Try again in a moment.";
  return "We couldn't reach the server. Check your connection and try again.";
}

/**
 * Submits the registration through the create-registration Function (it holds
 * the API key and sets consentAt, status and the POC/admin permissions).
 * Dev mock mode skips the network.
 */
export async function submitRegistration(input: RegistrationInput): Promise<{ id: string }> {
  if (publicConfig.dev.mockAuth) return { id: "mock-registration" };
  const aw = getAppwrite();
  if (!aw) throw new RegistrationError("not_configured");
  const exec = await aw.functions.createExecution({
    functionId: REGISTER_FUNCTION_ID,
    body: JSON.stringify(input),
    async: false,
  });
  let body: { ok?: boolean; id?: string; error?: string } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON response */
  }
  if (exec.responseStatusCode >= 400 || !body.ok || !body.id)
    throw new RegistrationError(body.error ?? "server_error");
  return { id: body.id };
}
