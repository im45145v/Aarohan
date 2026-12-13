/**
 * SBI ePay endpoints and server env readers. Never imported from client components.
 */

export type SbiEpayMode = "test" | "live";

const ENDPOINTS = {
  test: {
    payment: "https://test.epay.sbiuat.bank.in/secure/AggregatorHostedListener",
    verification: "https://test.epay.sbiuat.bank.in/payagg/statusQuery/getStatusQuery",
  },
  live: {
    payment: "https://epay.sbi.bank.in/secure/AggregatorHostedListener",
    verification: "https://epay.sbi.bank.in/payagg/statusQuery/getStatusQuery",
  },
} as const;

export type SbiEpayServerConfig = {
  mode: SbiEpayMode;
  merchantId: string;
  merchantKey: string;
  aggregatorId: string;
  paymentUrl: string;
  verificationUrl: string;
  /** Optional multi-account routing identifier from the SBI merchant panel. */
  accountIdentifier: string | null;
  siteUrl: string;
};

function trimSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Read SBI credentials from process.env (Function or Next server).
 * Throws if required values are missing so we fail closed.
 */
export function getSbiEpayServerConfig(env: NodeJS.ProcessEnv = process.env): SbiEpayServerConfig {
  const mode: SbiEpayMode = env.SBI_EPAY_MODE === "live" ? "live" : "test";
  const merchantId = (env.SBI_EPAY_MERCHANT_ID ?? "").trim();
  const merchantKey = (env.SBI_EPAY_MERCHANT_KEY ?? "").trim();
  if (!merchantId) throw new Error("SBI_EPAY_MERCHANT_ID is not set");
  if (!merchantKey) throw new Error("SBI_EPAY_MERCHANT_KEY is not set");

  const aggregatorId = (env.SBI_EPAY_AGGREGATOR_ID ?? "SBIEPAY").trim() || "SBIEPAY";
  const paymentUrl = (env.SBI_EPAY_PAYMENT_URL ?? "").trim() || ENDPOINTS[mode].payment;
  const verificationUrl = (env.SBI_EPAY_VERIFICATION_URL ?? "").trim() || ENDPOINTS[mode].verification;
  const accountIdentifier = (env.SBI_EPAY_ACCOUNT_IDENTIFIER ?? "").trim() || null;
  const siteUrl = trimSlash(env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");

  return {
    mode,
    merchantId,
    merchantKey,
    aggregatorId,
    paymentUrl,
    verificationUrl,
    accountIdentifier,
    siteUrl,
  };
}

export function sbiCallbackUrl(siteUrl: string): string {
  return `${trimSlash(siteUrl)}/api/payments/sbi/callback`;
}
