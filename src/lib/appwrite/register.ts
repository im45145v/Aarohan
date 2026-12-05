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
  registration_locked: "This registration is already approved, so it can't be changed.",
  unauthenticated: "Your session ended. Sign in again.",
  invalid_name: "Enter your full name.",
  invalid_roll_no: "Enter your roll number.",
  invalid_phone: "Enter a valid 10-digit mobile number.",
  email_mismatch: "The email must match the one you signed in with.",
  invalid_college: "Choose your IIM.",
  invalid_gender: "Choose Male or Female.",
  no_sports: "Pick at least one sport.",
  sport_not_allowed_for_gender:
    "One of the selected events isn't open to your category. Untick it and try again.",
};

export function registrationMessage(e: unknown): string {
  if (e instanceof RegistrationError)
    return MESSAGES[e.code] ?? "We couldn't save your registration. Try again in a moment.";
  return "We couldn't reach the server. Check your connection and try again.";
}

/**
 * Submits the registration through the create-registration Function (it holds
 * the API key and sets status and the POC/admin permissions).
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
