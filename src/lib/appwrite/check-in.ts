"use client";

import { publicConfig } from "@/config/env";
import { getAppwrite } from "./client";
import { GENERATE_QR_TOKEN_FUNCTION_ID, MARK_CHECK_IN_FUNCTION_ID, VERIFY_QR_TOKEN_FUNCTION_ID } from "./ids";

/**
 * Generate a signed QR token for the authenticated user's pass.
 * Returns the token string or throws an error.
 */
export async function generateQrToken(): Promise<string> {
  if (publicConfig.dev.mockAuth) {
    // In mock mode, return a fake token
    return "mock.token.12345";
  }

  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const exec = await aw.functions.createExecution({
    functionId: GENERATE_QR_TOKEN_FUNCTION_ID,
    body: "",
    async: false,
  });

  let body: { token?: string; error?: string } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    throw new Error("Invalid response from server");
  }

  if (exec.responseStatusCode >= 400 || !body.token) {
    throw new Error(body.error ?? "Failed to generate token");
  }

  return body.token;
}

export interface VerifyQrResult {
  valid: boolean;
  registration?: {
    id: string;
    userId: string;
    name: string;
    college: string;
    collegeSlug: string;
    sports: string[];
    status: string;
    checkedIn: boolean;
    checkedInAt: string | null;
  };
  payment?: {
    status: string;
    mode: string;
    amount: number;
  } | null;
  error?: string;
}

/**
 * Verify a QR token and return participant details (staff only).
 */
export async function verifyQrToken(token: string): Promise<VerifyQrResult> {
  if (publicConfig.dev.mockAuth) {
    // Mock response
    return {
      valid: true,
      registration: {
        id: "mock-reg-id",
        userId: "mock-user",
        name: "Test Participant",
        college: "IIM Ranchi",
        collegeSlug: "ranchi",
        sports: ["athletics-men"],
        status: "approved",
        checkedIn: false,
        checkedInAt: null,
      },
      payment: {
        status: "verified",
        mode: "manual_upi",
        amount: 942.82,
      },
    };
  }

  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const exec = await aw.functions.createExecution({
    functionId: VERIFY_QR_TOKEN_FUNCTION_ID,
    body: JSON.stringify({ token }),
    async: false,
  });

  let body: VerifyQrResult = { valid: false, error: "Unknown error" };
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    throw new Error("Invalid response from server");
  }

  return body;
}

export interface CheckInResult {
  success: boolean;
  checkedInAt?: string;
  checkedInBy?: string;
  alreadyCheckedIn?: boolean;
  message?: string;
  error?: string;
}

/**
 * Mark a participant as checked in (staff only).
 */
export async function markCheckIn(registrationId: string): Promise<CheckInResult> {
  if (publicConfig.dev.mockAuth) {
    return {
      success: true,
      checkedInAt: new Date().toISOString(),
      checkedInBy: "mock-admin@example.com",
    };
  }

  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const exec = await aw.functions.createExecution({
    functionId: MARK_CHECK_IN_FUNCTION_ID,
    body: JSON.stringify({ registrationId }),
    async: false,
  });

  let body: CheckInResult = { success: false, error: "Unknown error" };
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    throw new Error("Invalid response from server");
  }

  return body;
}
