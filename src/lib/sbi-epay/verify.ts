/**
 * Server-to-server double verification against SBI statusQuery.
 * Never trust the browser callback alone.
 */
import {
  amountsMatch,
  buildSbiStatusQueryRequest,
  isSbiSuccessStatus,
  parseSbiVerificationPipe,
  type SbiCallbackPayload,
} from "./protocol";

export type DoubleVerifyInput = {
  verificationUrl: string;
  aggregatorId: string;
  merchantId: string;
  orderId: string;
  amount: number;
  atrn?: string | null;
  /** Injected for tests. */
  fetchImpl?: typeof fetch;
};

export type DoubleVerifyResult =
  | { ok: true; payload: SbiCallbackPayload }
  | { ok: false; error: string; payload?: SbiCallbackPayload };

export async function doubleVerifySbiPayment(input: DoubleVerifyInput): Promise<DoubleVerifyResult> {
  const fetchFn = input.fetchImpl ?? fetch;
  const queryRequest = buildSbiStatusQueryRequest(
    input.merchantId,
    input.orderId,
    input.amount,
    input.atrn,
  );

  const body = new URLSearchParams({
    queryRequest,
    aggregatorId: input.aggregatorId,
    merchantId: input.merchantId,
  });

  let responseText = "";
  try {
    const res = await fetchFn(input.verificationUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(60_000),
    });
    responseText = (await res.text()).trim();
    if (!res.ok && !responseText) {
      return { ok: false, error: "sbi_epay_verify_http" };
    }
  } catch {
    return { ok: false, error: "sbi_epay_verify_network" };
  }

  if (!responseText) return { ok: false, error: "sbi_epay_verify_empty" };

  let payload: SbiCallbackPayload;
  try {
    payload = parseSbiVerificationPipe(responseText, input.orderId, input.amount);
  } catch {
    return { ok: false, error: "sbi_epay_verify_parse" };
  }

  if (payload.orderId && payload.orderId !== input.orderId) {
    return { ok: false, error: "sbi_epay_order_mismatch", payload };
  }
  if (!amountsMatch(payload.amount, input.amount)) {
    return { ok: false, error: "sbi_epay_amount_mismatch", payload };
  }
  if (!isSbiSuccessStatus(payload.status)) {
    return { ok: false, error: "sbi_epay_not_success", payload };
  }

  return { ok: true, payload };
}
