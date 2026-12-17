/** Pure helpers for the bank-pay-start response. Kept free of browser SDK imports so tests can load them. */

/** The form the browser submits to the bank, as returned by the bank-pay-start Function. */
export interface GatewayRequest {
  action: string;
  method: "GET" | "POST";
  fields: Record<string, string>;
}

/** Only https destinations (or localhost in dev) are followed: the response is never trusted blindly. */
export function isSafeGatewayRequest(r: unknown): r is GatewayRequest {
  if (!r || typeof r !== "object") return false;
  const g = r as Partial<GatewayRequest>;
  if (typeof g.action !== "string" || (g.method !== "GET" && g.method !== "POST")) return false;
  if (!g.fields || typeof g.fields !== "object") return false;
  if (!Object.values(g.fields).every((v) => typeof v === "string")) return false;
  try {
    const u = new URL(g.action);
    return u.protocol === "https:" || (u.protocol === "http:" && u.hostname === "localhost");
  } catch {
    return false;
  }
}
