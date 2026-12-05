"use client";

import { Query } from "appwrite";
import { publicConfig } from "@/config/env";
import { getAppwrite } from "./client";
import { DATABASE_ID, TABLES, APPROVE_REGISTRATION_FUNCTION_ID } from "./ids";
import type { RegistrationRow, PaymentRow, CollegeRow } from "./types";

export interface ApprovalResult {
  /** True when an approval email was handed to Appwrite. Null when no email was attempted. */
  emailSent: boolean | null;
}

export interface RegistrationWithPayment {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  userId: string;
  collegeId: string;
  rollNo: string;
  phone: string;
  email: string;
  sports: string[];
  status: "pending" | "approved" | "rejected";
  approvedBy?: string | null;
  createdAt: string;
  payment?: PaymentRow | null;
  participantName?: string | null;
}

export class ApprovalError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/**
 * Fetches registrations for a college (POC view) or all registrations (admin view).
 * Returns registrations with their payment status.
 * Pass the college slug (not ID) for filtering, or null for all colleges.
 */
export async function fetchRegistrationsForCollege(
  collegeSlug: string | null,
): Promise<RegistrationWithPayment[]> {
  const aw = getAppwrite();
  if (!aw) return [];

  let targetCollegeId: string | null = null;
  if (collegeSlug) {
    const collegesRes = await aw.tables.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.colleges,
      queries: [Query.equal("slug", collegeSlug), Query.limit(1)],
    });
    const colleges = collegesRes.rows as unknown as CollegeRow[];
    if (colleges.length > 0) {
      targetCollegeId = colleges[0].$id;
    }
  }

  const queries: string[] = [Query.orderDesc("$createdAt"), Query.limit(500)];
  if (targetCollegeId) {
    queries.push(Query.equal("collegeId", targetCollegeId));
  }

  const registrations = await aw.tables.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLES.registrations,
    queries,
  });

  const rows = registrations.rows as unknown as RegistrationRow[];

  const registrationIds = rows.map((r) => r.$id);
  let payments: PaymentRow[] = [];
  if (registrationIds.length > 0) {
    const paymentQueries = [Query.equal("registrationId", registrationIds), Query.limit(500)];
    const paymentsRes = await aw.tables.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.payments,
      queries: paymentQueries,
    });
    payments = paymentsRes.rows as unknown as PaymentRow[];
  }

  return rows.map((reg) => {
    const rawReg = reg as unknown as Record<string, unknown>;
    return {
      $id: reg.$id,
      $createdAt: reg.$createdAt,
      $updatedAt: reg.$updatedAt,
      userId: reg.userId,
      collegeId: reg.collegeId as string,
      rollNo: rawReg.rollNo as string,
      phone: rawReg.phone as string,
      email: rawReg.email as string,
      sports: reg.sports,
      status: reg.status,
      approvedBy: (rawReg.approvedBy as string | null | undefined) ?? null,
      createdAt: rawReg.createdAt as string,
      payment: payments.find((p) => p.registrationId === reg.$id) ?? null,
      participantName: rawReg.email as string,
    };
  });
}

/**
 * Approves or rejects a registration through the approve-registration Function.
 */
export async function approveOrRejectRegistration(
  registrationId: string,
  status: "approved" | "rejected",
): Promise<ApprovalResult> {
  if (publicConfig.dev.mockAuth) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { emailSent: null };
  }

  const aw = getAppwrite();
  if (!aw) throw new ApprovalError("not_configured");

  const exec = await aw.functions.createExecution({
    functionId: APPROVE_REGISTRATION_FUNCTION_ID,
    body: JSON.stringify({ registrationId, status }),
    async: false,
  });

  let body: { ok?: boolean; error?: string; emailSent?: unknown } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON response */
  }

  if (exec.responseStatusCode >= 400 || !body.ok) {
    throw new ApprovalError(body.error ?? "server_error");
  }

  return { emailSent: typeof body.emailSent === "boolean" ? body.emailSent : null };
}

export function approvalErrorMessage(e: unknown): string {
  if (e instanceof ApprovalError) {
    const messages: Record<string, string> = {
      unauthenticated: "Your session ended. Sign in again.",
      forbidden: "You don't have permission to approve this registration.",
      registration_not_found: "This registration could not be found.",
      invalid_status: "Invalid approval status.",
      not_configured: "The system is not configured yet.",
    };
    return messages[e.code] ?? "Could not update the registration. Try again.";
  }
  return "Could not reach the server. Check your connection and try again.";
}

/**
 * Fetch a single college by ID for college slug resolution.
 */
export async function fetchCollegeById(collegeId: string): Promise<CollegeRow | null> {
  const aw = getAppwrite();
  if (!aw) return null;

  try {
    const college = await aw.tables.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.colleges,
      rowId: collegeId,
    });
    return college as unknown as CollegeRow;
  } catch {
    return null;
  }
}
