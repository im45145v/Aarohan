/**
 * Pure SBI ePay Aggregator-Hosted request/response helpers (no I/O).
 * Used by Appwrite Functions, the callback route, and unit tests.
 */

/** Amount as SBI expects: two decimal places, no grouping. */
export function formatSbiAmount(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("sbi_epay_invalid_amount");
  return amount.toFixed(2);
}

/** Compare rupee amounts in paise to avoid float drift attacks. */
export function amountsMatch(a: number, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.round(a * 100) === Math.round(b * 100);
}

/** Strip characters that break SBI pipe packets. */
export function sanitizeSbiPacketValue(value: string): string {
  return value.replace(/[|=]/g, "-").replace(/[\r\n]/g, "").trim();
}

export type SbiInitiateInput = {
  merchantId: string;
  amount: number;
  successUrl: string;
  failUrl: string;
  orderId: string;
  customerId: string;
  otherDetails?: string;
  aggregatorId?: string;
  /** ISO country; official samples use IND. */
  country?: string;
  currency?: string;
};

/**
 * Build the EncryptTrans plaintext.
 * Format (official Aggregator Hosted):
 * MerchantId|OperatingMode|MerchantCountry|MerchantCurrency|PostingAmount|
 * OtherDetails|SuccessURL|FailURL|AggregatorId|MerchantOrderNo|
 * MerchantCustomerID|Paymode|Accesmedium|TransactionSource
 */
export function buildSbiRequestPipe(input: SbiInitiateInput): string {
  const amount = formatSbiAmount(input.amount);
  const other = sanitizeSbiPacketValue(input.otherDetails ?? "Aarohan");
  const aggregator = input.aggregatorId ?? "SBIEPAY";
  const country = input.country ?? "IND";
  const currency = input.currency ?? "INR";
  const orderId = sanitizeSbiPacketValue(input.orderId);
  const customerId = sanitizeSbiPacketValue(input.customerId);
  if (!orderId || !customerId) throw new Error("sbi_epay_missing_ids");
  if (!input.merchantId.trim()) throw new Error("sbi_epay_merchant_missing");
  if (!input.successUrl.trim() || !input.failUrl.trim()) throw new Error("sbi_epay_urls_missing");

  return [
    input.merchantId.trim(),
    "DOM",
    country,
    currency,
    amount,
    other || "Aarohan",
    input.successUrl.trim(),
    input.failUrl.trim(),
    aggregator,
    orderId,
    customerId,
    "NB",
    "ONLINE",
    "ONLINE",
  ].join("|");
}

export type SbiCallbackPayload = {
  orderId: string;
  status: string;
  amount: number;
  sbiTransactionId: string | null;
  currency: string | null;
  paymode: string | null;
  otherDetails: string | null;
  message: string | null;
  bankReferenceNo: string | null;
  raw: string;
};

const SUCCESS = new Set(["SUCCESS", "SUCCESSFUL"]);
const FAILED = new Set(["FAIL", "FAILED", "FAILURE"]);
const PENDING = new Set(["PENDING", "IN_PROCESS", "AWAITED"]);

export function isSbiSuccessStatus(status: string): boolean {
  return SUCCESS.has(status.toUpperCase());
}

export function isSbiFailedStatus(status: string): boolean {
  return FAILED.has(status.toUpperCase());
}

export function isSbiPendingStatus(status: string): boolean {
  return PENDING.has(status.toUpperCase());
}

/**
 * Parse decrypted callback / response pipe strings.
 * Supports the official manual layout and a common legacy layout.
 */
export function parseSbiCallbackPipe(decrypted: string): SbiCallbackPayload {
  const raw = decrypted.trim();
  if (!raw) throw new Error("sbi_epay_empty_response");
  const tokens = raw.split("|");
  if (tokens.length < 2) throw new Error("sbi_epay_malformed_response");

  const legacyStatus = tokens[1]?.trim().toUpperCase() ?? "";
  const isLegacy = SUCCESS.has(legacyStatus) || FAILED.has(legacyStatus) || PENDING.has(legacyStatus);

  if (isLegacy) {
    return {
      orderId: tokens[0]?.trim() ?? "",
      status: legacyStatus,
      sbiTransactionId: emptyToNull(tokens[2]),
      amount: numericOrZero(tokens[3]),
      currency: emptyToNull(tokens[4]),
      otherDetails: emptyToNull(tokens[5]),
      message: null,
      bankReferenceNo: emptyToNull(tokens[8]),
      paymode: emptyToNull(tokens[11]),
      raw,
    };
  }

  // Official: orderReqId|atrn|transStatus|amount|currency|paymode|otherDetails|message|...
  return {
    orderId: tokens[0]?.trim() ?? "",
    sbiTransactionId: emptyToNull(tokens[1]),
    status: (tokens[2]?.trim() ?? "UNKNOWN").toUpperCase(),
    amount: numericOrZero(tokens[3]),
    currency: emptyToNull(tokens[4]),
    paymode: emptyToNull(tokens[5]),
    otherDetails: emptyToNull(tokens[6]),
    message: emptyToNull(tokens[7]),
    bankReferenceNo: emptyToNull(tokens[9]),
    raw,
  };
}

/**
 * Parse double-verification (statusQuery) response bodies.
 * Several live formats exist; we accept the common ones and fall back carefully.
 */
export function parseSbiVerificationPipe(
  responseBody: string,
  queryOrderId: string,
  queryAmount: number,
): SbiCallbackPayload {
  const raw = responseBody.trim();
  if (!raw) throw new Error("sbi_epay_empty_verification");
  const tokens = raw.split("|");

  if (tokens.length === 1) {
    const upper = raw.toUpperCase();
    return {
      orderId: queryOrderId,
      status: upper.includes("SUCCESS") ? "SUCCESS" : "FAILED",
      amount: queryAmount,
      sbiTransactionId: null,
      currency: null,
      paymode: null,
      otherDetails: null,
      message: raw,
      bankReferenceNo: null,
      raw,
    };
  }

  // Format: merchantId|atrn|status|country|currency|other|orderId|amount|message
  if (
    (tokens[6] && tokens[6].trim() === queryOrderId) ||
    (tokens.length >= 9 && !isNumeric(tokens[2]) && (isNumeric(tokens[7]) || tokens[7]?.trim() === "NA"))
  ) {
    return {
      orderId: emptyToNull(tokens[6]) ?? queryOrderId,
      sbiTransactionId: emptyToNull(tokens[1]),
      status: (tokens[2]?.trim() ?? "UNKNOWN").toUpperCase(),
      amount: isNumeric(tokens[7]) ? Number(tokens[7]) : queryAmount,
      currency: emptyToNull(tokens[4]),
      paymode: null,
      otherDetails: emptyToNull(tokens[5]),
      message: emptyToNull(tokens[8]),
      bankReferenceNo: null,
      raw,
    };
  }

  // Format: atrn|status|country|currency|other|orderId|amount|message
  if ((tokens[5] && tokens[5].trim() === queryOrderId) || (tokens[5] && isNumeric(tokens[6]))) {
    return {
      orderId: emptyToNull(tokens[5]) ?? queryOrderId,
      sbiTransactionId: emptyToNull(tokens[0]),
      status: (tokens[1]?.trim() ?? "UNKNOWN").toUpperCase(),
      amount: isNumeric(tokens[6]) ? Number(tokens[6]) : queryAmount,
      currency: emptyToNull(tokens[3]),
      paymode: null,
      otherDetails: emptyToNull(tokens[4]),
      message: emptyToNull(tokens[7]),
      bankReferenceNo: null,
      raw,
    };
  }

  // Legacy: orderId|status|amount|sbiRef
  return {
    orderId: emptyToNull(tokens[0]) ?? queryOrderId,
    status: (tokens[1]?.trim() ?? "UNKNOWN").toUpperCase(),
    amount: isNumeric(tokens[2]) ? Number(tokens[2]) : queryAmount,
    sbiTransactionId: emptyToNull(tokens[3]),
    currency: null,
    paymode: null,
    otherDetails: null,
    message: null,
    bankReferenceNo: null,
    raw,
  };
}

/** queryRequest for statusQuery: ATRN|MerchantId|OrderId|Amount */
export function buildSbiStatusQueryRequest(
  merchantId: string,
  orderId: string,
  amount: number,
  atrn?: string | null,
): string {
  const atrnPrefix = atrn && atrn !== "NA" ? atrn : "";
  return `${atrnPrefix}|${merchantId}|${sanitizeSbiPacketValue(orderId)}|${formatSbiAmount(amount)}`;
}

function emptyToNull(v: string | undefined): string | null {
  if (v == null) return null;
  const t = v.trim();
  if (!t || t === "NA" || t.toUpperCase() === "NULL") return null;
  return t;
}

function isNumeric(v: string | undefined): boolean {
  if (v == null) return false;
  const t = v.trim();
  return t !== "" && Number.isFinite(Number(t));
}

function numericOrZero(v: string | undefined): number {
  return isNumeric(v) ? Number(v!.trim()) : 0;
}
