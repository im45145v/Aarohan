/**
 * Registration status emails. A mail failure must not undo the status change.
 */
import type { Client } from "node-appwrite";
import { approvalEmailMessage, dashboardUrlFromSite } from "../../../src/lib/approval-email";
import { rejectionEmail, registerEditUrlFromSite } from "../../../src/lib/participant-email";
import { deliverParticipantEmail, participantName } from "../../_shared/send-participant-email";

function committeeEmail(): string {
  return process.env.COMMITTEE_EMAIL ?? "";
}

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "";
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
  const sports = Array.isArray(details.sports)
    ? details.sports.filter((sport): sport is string => typeof sport === "string")
    : [];
  const name = await participantName(clients, details.userId);
  const committee = committeeEmail();
  const built = approvalEmailMessage(
    {
      name,
      collegeName: details.collegeName,
      sports,
      dashboardUrl: dashboardUrlFromSite(siteUrl()),
      committeeEmail: committee,
    },
    typeof details.email === "string" ? details.email : "",
    "pending",
  );
  return deliverParticipantEmail(
    clients,
    details.email,
    {
      subject: built.subject,
      content: built.content,
      replyToEmail: built.replyToEmail,
      replyToName: built.replyToName,
    },
    logError,
    "Approval email",
  );
}

export async function sendRejectionEmail(
  clients: Client[],
  details: { userId: string; email: unknown },
  logError: (message: string) => void,
): Promise<boolean> {
  const message = rejectionEmail({
    name: await participantName(clients, details.userId),
    linkUrl: registerEditUrlFromSite(siteUrl()),
    committeeEmail: committeeEmail(),
  });
  return deliverParticipantEmail(clients, details.email, message, logError, "Rejection email");
}
