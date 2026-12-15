import crypto from "node:crypto";
import http from "node:http";
import https from "node:https";

/**
 * Calls a bank API through the static-IP relay (see relay/README.md).
 * Appwrite Functions have no fixed outbound IP, so anything the bank must
 * whitelist goes through here. The bank's own keys stay in the Function; the
 * relay only forwards.
 *
 * Env (Function): RELAY_URL, RELAY_HMAC_SECRET, RELAY_CA_CERT (optional PEM,
 * only when the relay uses a self-signed certificate).
 */

export interface RelayRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

export interface RelayResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export interface RelayConfig {
  relayUrl?: string;
  secret?: string;
  caCert?: string;
  timeoutMs?: number;
}

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

export async function callViaRelay(req: RelayRequest, cfg: RelayConfig = {}): Promise<RelayResponse> {
  const relayUrl = cfg.relayUrl ?? process.env.RELAY_URL;
  const secret = cfg.secret ?? process.env.RELAY_HMAC_SECRET;
  const caCert = cfg.caCert ?? process.env.RELAY_CA_CERT;
  if (!relayUrl || !secret) throw new Error("RELAY_URL and RELAY_HMAC_SECRET must be set");

  const target = new URL("/forward", relayUrl);
  if (target.protocol !== "https:" && !LOCAL_HOSTS.has(target.hostname)) {
    throw new Error("RELAY_URL must be https");
  }

  const body = JSON.stringify({
    url: req.url,
    method: req.method ?? "POST",
    headers: req.headers ?? {},
    body: req.body ?? "",
  });
  const timestamp = String(Date.now());
  const nonce = crypto.randomBytes(16).toString("hex");
  const sig = crypto.createHmac("sha256", secret).update(`${timestamp}.${nonce}.${body}`).digest("hex");

  const transport = target.protocol === "https:" ? https : http;
  const raw = await new Promise<{ status: number; text: string }>((resolve, reject) => {
    const r = transport.request(
      target,
      {
        method: "POST",
        timeout: cfg.timeoutMs ?? 30_000,
        ...(caCert && target.protocol === "https:" ? { ca: caCert } : {}),
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(body),
          "x-relay-timestamp": timestamp,
          "x-relay-nonce": nonce,
          "x-relay-signature": sig,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () =>
          resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }),
        );
      },
    );
    r.on("timeout", () => r.destroy(new Error("relay timeout")));
    r.on("error", reject);
    r.end(body);
  });

  let parsed: Partial<RelayResponse> & { error?: string };
  try {
    parsed = JSON.parse(raw.text);
  } catch {
    throw new Error(`relay returned non-JSON (HTTP ${raw.status})`);
  }
  if (raw.status !== 200) throw new Error(`relay error ${raw.status}: ${parsed.error ?? "unknown"}`);
  return { status: parsed.status ?? 0, headers: parsed.headers ?? {}, body: parsed.body ?? "" };
}
