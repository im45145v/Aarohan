/**
 * Sends one plain-text email through Appwrite Messaging.
 * A missing provider or a key without messages.write returns false.
 * The address is never written to the log.
 */
import { Client, ID, Messaging, Users } from "node-appwrite";
import type { OutboundEmail } from "../../src/lib/participant-email";
import { functionClient } from "./appwrite";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Dynamic key first, then the function API key, so messages.write on either one can send. */
export function mailClients(dynamicKey: string | undefined, primary: Client): Client[] {
  if (!dynamicKey || !process.env.APPWRITE_API_KEY) return [primary];
  return [primary, functionClient()];
}

export async function participantName(clients: Client[], userId: string): Promise<string> {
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

function statusCode(error: unknown): number | undefined {
  return (error as { code?: number }).code;
}

function isPermissionError(error: unknown): boolean {
  const code = statusCode(error);
  return code === 401 || code === 403;
}

export async function deliverParticipantEmail(
  clients: Client[],
  to: unknown,
  message: OutboundEmail,
  logError: (message: string) => void,
  label: string,
): Promise<boolean> {
  const address = typeof to === "string" ? to.trim() : "";
  if (!EMAIL_PATTERN.test(address)) {
    logError(`${label} skipped: registration has no usable email address`);
    return false;
  }

  const payload = {
    messageId: ID.unique(),
    subject: message.subject,
    content: message.content,
    emails: [address],
    html: false as const,
    ...(message.replyToEmail ? { replyToEmail: message.replyToEmail, replyToName: message.replyToName } : {}),
  };

  let denied = false;
  for (const client of clients) {
    try {
      await new Messaging(client).createEmail(payload);
      return true;
    } catch (error) {
      if (isPermissionError(error)) {
        denied = true;
        continue;
      }
      const code = statusCode(error);
      logError(`${label} failed${code ? ` (${code})` : ""}`);
      return false;
    }
  }

  logError(denied ? `${label} failed (403)` : `${label} failed`);
  return false;
}
