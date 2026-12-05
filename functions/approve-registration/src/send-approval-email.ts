/**
 * Sends the approval email through Appwrite Messaging.
 * A missing provider or a key without messages.write must not undo the approval.
 */
import { Client, ID, Messaging, Users } from "node-appwrite";
import { approvalEmailMessage, dashboardUrlFromSite } from "../../../src/lib/approval-email";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function statusCode(error: unknown): number | undefined {
  return (error as { code?: number }).code;
}

function isPermissionError(error: unknown): boolean {
  const code = statusCode(error);
  return code === 401 || code === 403;
}

async function participantName(clients: Client[], userId: string): Promise<string> {
  for (const client of clients) {
    try {
      const account = await new Users(client).get({ userId });
      return account.name ?? "";
    } catch {
      /* try the next key */
    }
  }
  return "";
}

export async function sendApprovalEmail(
  clients: Client[],
  details: {
    userId: string;
    email: unknown;
    collegeName: string;
    sports: unknown;
  },
  logError: (message: string) => void,
): Promise<boolean> {
  const to = typeof details.email === "string" ? details.email.trim() : "";
  if (!EMAIL_PATTERN.test(to)) {
    logError("Approval email skipped: registration has no usable email address");
    return false;
  }

  const sports = Array.isArray(details.sports)
    ? details.sports.filter((sport): sport is string => typeof sport === "string")
    : [];
  const message = approvalEmailMessage(
    {
      name: await participantName(clients, details.userId),
      collegeName: details.collegeName,
      sports,
      dashboardUrl: dashboardUrlFromSite(process.env.NEXT_PUBLIC_SITE_URL ?? ""),
      committeeEmail: process.env.COMMITTEE_EMAIL ?? "",
    },
    to,
    ID.unique(),
  );

  let denied = false;
  for (const client of clients) {
    try {
      await new Messaging(client).createEmail(message);
      return true;
    } catch (error) {
      if (isPermissionError(error)) {
        denied = true;
        continue;
      }
      const code = statusCode(error);
      logError(`Approval email failed${code ? ` (${code})` : ""}`);
      return false;
    }
  }

  logError(denied ? "Approval email failed (403)" : "Approval email failed");
  return false;
}
