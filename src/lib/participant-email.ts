/**
 * Emails for a rejected registration and for a reviewed payment.
 * The approval email lives in approval-email.ts. None of these bodies include
 * phone, gender, roll number, or the participant's own address.
 */
import { FEST } from "@/data/fest";
import { approvalReplyToName, pageUrlFromSite } from "@/lib/approval-email";

export interface StatusEmailInput {
  name: string;
  /** Absolute link, or empty when the site URL is not configured. */
  linkUrl: string;
  committeeEmail: string;
}

export interface PaymentEmailInput extends StatusEmailInput {
  /** Shown only to the participant, on a rejected payment. */
  reason: string;
}

function oneLine(value: string): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clip(value: string, max: number): string {
  const line = oneLine(value);
  if (line.length <= max) return line;
  return `${line.slice(0, max - 1)}…`;
}

function greeting(name: string): string {
  const clean = oneLine(name);
  return clean ? `Hello ${clean},` : "Hello,";
}

function replyTo(committeeEmail: string): { replyToEmail?: string; replyToName?: string } {
  const committee = oneLine(committeeEmail);
  return committee ? { replyToEmail: committee, replyToName: approvalReplyToName() } : {};
}

function signOff(lines: string[], committeeEmail: string, linkUrl: string, linkLine: string) {
  const link = linkUrl.trim();
  if (/^https?:\/\//i.test(link)) {
    lines.push("", linkLine, link);
  } else {
    lines.push("", "Sign in on the Aarohan website and open your dashboard.");
  }
  const committee = oneLine(committeeEmail);
  if (committee) lines.push("", `Questions? Write to ${committee}.`);
  lines.push("", approvalReplyToName());
}

export function shouldEmailRejection(previousStatus: unknown, nextStatus: unknown): boolean {
  return nextStatus === "rejected" && previousStatus !== "rejected";
}

export function shouldEmailPayment(previousStatus: unknown, nextStatus: unknown): boolean {
  if (nextStatus !== "verified" && nextStatus !== "rejected") return false;
  return previousStatus !== nextStatus;
}

export function rejectionEmailSubject(): string {
  return `Your ${FEST.name} registration was not approved`;
}

export function rejectionEmailBody(input: StatusEmailInput): string {
  const lines = [greeting(input.name), "", `Your registration for ${FEST.name} was not approved.`];
  signOff(lines, input.committeeEmail, input.linkUrl, "Update your details and send them back for review:");
  return lines.join("\n");
}

export function paymentVerifiedSubject(): string {
  return `Your ${FEST.name} payment is confirmed`;
}

export function paymentVerifiedBody(input: StatusEmailInput): string {
  const lines = [greeting(input.name), "", `Your payment for ${FEST.name} is confirmed.`];
  signOff(lines, input.committeeEmail, input.linkUrl, "Open your dashboard for your QR pass:");
  return lines.join("\n");
}

export function paymentRejectedSubject(): string {
  return `Your ${FEST.name} payment was not accepted`;
}

export function paymentRejectedBody(input: PaymentEmailInput): string {
  const lines = [greeting(input.name), "", `Your payment for ${FEST.name} was not accepted.`];
  const reason = clip(input.reason, 240);
  if (reason) lines.push("", `Reason: ${reason}`);
  signOff(lines, input.committeeEmail, input.linkUrl, "Submit a new UTR from your dashboard:");
  return lines.join("\n");
}

export interface OutboundEmail {
  subject: string;
  content: string;
  replyToEmail?: string;
  replyToName?: string;
}

export function rejectionEmail(input: StatusEmailInput): OutboundEmail {
  return {
    subject: rejectionEmailSubject(),
    content: rejectionEmailBody(input),
    ...replyTo(input.committeeEmail),
  };
}

export function paymentVerifiedEmail(input: StatusEmailInput): OutboundEmail {
  return {
    subject: paymentVerifiedSubject(),
    content: paymentVerifiedBody(input),
    ...replyTo(input.committeeEmail),
  };
}

export function paymentRejectedEmail(input: PaymentEmailInput): OutboundEmail {
  return {
    subject: paymentRejectedSubject(),
    content: paymentRejectedBody(input),
    ...replyTo(input.committeeEmail),
  };
}

export function registerEditUrlFromSite(siteUrl: string): string {
  return pageUrlFromSite(siteUrl, "/register?edit=1");
}

/** Staff note after a rejection email. Empty when no email was attempted. */
export function rejectionEmailNotice(emailSent: boolean | null): string {
  if (emailSent === true) return "Rejected. An email is on its way.";
  if (emailSent === false) return "Rejected. The email could not be sent.";
  return "";
}

/** Staff note after a payment review email. */
export function paymentEmailNotice(action: "verify" | "reject", emailSent: boolean | null): string {
  if (emailSent === null) return "";
  const done = action === "verify" ? "Verified" : "Rejected";
  if (emailSent) return `${done}. An email is on its way.`;
  return `${done}. The email could not be sent.`;
}
