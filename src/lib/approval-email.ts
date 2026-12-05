/**
 * Copy for the email a participant receives when a POC or admin approves
 * their registration. Pure: the approve-registration Function sends it.
 * The body never includes phone, gender, roll number or the participant's
 * email address.
 */
import { FEST } from "@/data/fest";
import { sportLabel } from "@/data/sports";

export interface ApprovalEmailInput {
  name: string;
  collegeName: string;
  sports: readonly string[];
  /** Absolute dashboard URL, or empty when the site URL is not configured. */
  dashboardUrl: string;
  /** Committee reply-to. Empty when COMMITTEE_EMAIL is unset. */
  committeeEmail: string;
}

export function shouldEmailApproval(previousStatus: unknown, nextStatus: unknown): boolean {
  return nextStatus === "approved" && previousStatus !== "approved";
}

export function approvalEmailSubject(): string {
  return `Your ${FEST.name} registration is approved`;
}

export function approvalReplyToName(): string {
  return `${FEST.host} Sports Committee`;
}

/** An absolute site URL, or "" when the site URL is missing or not http(s). */
export function pageUrlFromSite(siteUrl: string, path: string): string {
  const base = siteUrl.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) return "";
  if (!path.startsWith("/") || path.startsWith("//")) return "";
  return `${base}${path}`;
}

/** `https://host/dashboard`, or "" when the site URL is missing or not http(s). */
export function dashboardUrlFromSite(siteUrl: string): string {
  return pageUrlFromSite(siteUrl, "/dashboard");
}

function oneLine(value: string): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface ApprovalEmailMessage {
  messageId: string;
  subject: string;
  content: string;
  emails: string[];
  html: false;
  replyToEmail?: string;
  replyToName?: string;
}

/** Payload for Appwrite Messaging.createEmail. Reply-to is set only when the committee address is present. */
export function approvalEmailMessage(
  input: ApprovalEmailInput,
  to: string,
  messageId: string,
): ApprovalEmailMessage {
  const committeeEmail = oneLine(input.committeeEmail);
  return {
    messageId,
    subject: approvalEmailSubject(),
    content: approvalEmailBody({ ...input, committeeEmail }),
    emails: [to],
    html: false,
    ...(committeeEmail ? { replyToEmail: committeeEmail, replyToName: approvalReplyToName() } : {}),
  };
}

export function approvalEmailBody(input: ApprovalEmailInput): string {
  const name = oneLine(input.name);
  const greeting = name ? `Hello ${name},` : "Hello,";
  const college = oneLine(input.collegeName) || "your college";
  const events =
    input.sports.length > 0
      ? input.sports.map((id) => `- ${oneLine(sportLabel(id))}`).join("\n")
      : "- None listed";
  const lines = [
    greeting,
    "",
    `Your registration for ${FEST.name} is approved.`,
    "",
    `College: ${college}`,
    "Events:",
    events,
    "",
    `${FEST.name} is ${FEST.days[0]}–${FEST.days[2]} ${FEST.monthLabel} at ${FEST.venue}, ${FEST.city}.`,
  ];

  const dashboard = input.dashboardUrl.trim();
  if (/^https?:\/\//i.test(dashboard)) {
    lines.push("", "Open your dashboard for your QR pass and payment:", dashboard);
  } else {
    lines.push("", "Sign in on the Aarohan website for your QR pass and payment.");
  }

  const committee = oneLine(input.committeeEmail);
  if (committee) {
    lines.push("", `Questions? Write to ${committee}.`);
  }

  lines.push("", approvalReplyToName());
  return lines.join("\n");
}

/** Staff-facing note after an approval. Empty when no email was attempted. */
export function approvalResultNotice(emailSent: boolean | null): string {
  if (emailSent === true) return "Approved. A confirmation email is on its way.";
  if (emailSent === false) {
    return "Approved. The confirmation email could not be sent. Reject this registration and approve it again to retry.";
  }
  return "";
}
