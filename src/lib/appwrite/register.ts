"use client";

import { publicConfig } from "@/config/env";
import {
  VALIDATION_MESSAGES,
  type RegistrationInput,
  type ValidationErrorCode,
} from "@/lib/registration";
import { getAppwrite } from "./client";
import { REGISTER_FUNCTION_ID } from "./ids";

export class RegistrationError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const MESSAGES: Record<string, string> = {
  ...VALIDATION_MESSAGES,
  already_registered: "You've already registered. Check your dashboard.",
  registration_locked: "This registration is already approved, so it can't be changed.",
  unauthenticated: "Your session ended. Sign in again.",
  email_mismatch: "The email must match the one you signed in with.",
  not_configured: "Registration isn't available right now. Try again later.",
  server_error: "We couldn't save your registration. Try again in a moment.",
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

  // Never send a loose object — only the validated shape.
  const body: RegistrationInput = {
    name: input.name,
    rollNo: input.rollNo,
    phone: input.phone,
    email: input.email,
    collegeId: input.collegeId,
    gender: input.gender,
    sports: [...input.sports],
  };

  const exec = await aw.functions.createExecution({
    functionId: REGISTER_FUNCTION_ID,
    body: JSON.stringify(body),
    async: false,
  });
  let parsed: { ok?: boolean; id?: string; error?: string } = {};
  try {
    parsed = JSON.parse(exec.responseBody || "{}") as {
      ok?: boolean;
      id?: string;
      error?: string;
    };
  } catch {
    /* non-JSON response */
  }
  if (exec.responseStatusCode >= 400 || !parsed.ok || !parsed.id) {
    const code = parsed.error ?? "server_error";
    // Prefer known validation copy when the Function echoes a field error.
    if (code in VALIDATION_MESSAGES) {
      throw new RegistrationError(code as ValidationErrorCode);
    }
    throw new RegistrationError(code);
  }
  return { id: parsed.id };
}
