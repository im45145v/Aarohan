/**
 * The only way Functions write to `payment_events`. It accepts exactly three
 * fields (actor, action, paymentRef) plus the timestamp, so names, emails,
 * phone numbers, UTR screenshots or card data can never land in the audit log.
 */
import { ID, TablesDB, type Client } from "node-appwrite";
import { DATABASE_ID, TABLES } from "../../src/lib/appwrite/ids";

export type PaymentAction =
  | "order_created"
  | "order_reused"
  | "signature_verified"
  | "signature_failed"
  | "webhook_received"
  | "gateway_started"
  | "gateway_verified"
  | "gateway_failed"
  | "utr_submitted"
  | "utr_matched"
  | "utr_duplicate_flagged"
  | "payment_verified"
  | "payment_rejected"
  | "admin_override";

export interface PaymentEvent {
  /** Appwrite user ID, or a system actor such as "system:razorpay-webhook". Never a name or email. */
  actor: string;
  action: PaymentAction;
  /** Payment row ID or Razorpay order/payment ID. Never a UTR plus a name together. */
  paymentRef: string;
}

const SAFE_ID = /^[A-Za-z0-9:_\-.]{1,64}$/;

export async function logPaymentEvent(client: Client, event: PaymentEvent): Promise<void> {
  if (!SAFE_ID.test(event.actor) || !SAFE_ID.test(event.paymentRef)) {
    throw new Error("payment_events: actor and paymentRef must be plain IDs");
  }
  await new TablesDB(client).createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.paymentEvents,
    rowId: ID.unique(),
    data: {
      actor: event.actor,
      action: event.action,
      paymentRef: event.paymentRef,
      at: new Date().toISOString(),
    },
  });
}
