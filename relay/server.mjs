// Static-IP relay for bank API calls.
//
// Appwrite Functions and Render have no dedicated outbound IP, but a bank
// (ICICI) wants one IP to whitelist. This service runs on a host with an
// Elastic IP and forwards signed requests to an allowlist of bank hostnames.
//
// It holds no bank keys and stores nothing. Callers sign each request with
// HMAC-SHA256 (see functions/_shared/relay-client.ts).
//
// Env: RELAY_HMAC_SECRET (>=32 chars), RELAY_ALLOWED_HOSTS (comma list of exact
// hostnames; empty = forward nothing), PORT (default 8080), HOST (default 127.0.0.1).

import http from "node:http";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

const STRIP_REQUEST_HEADERS = new Set([
  "host",
  "content-length",
  "connection",
  "transfer-encoding",
  "keep-alive",
  "upgrade",
  "proxy-authorization",
]);
const STRIP_RESPONSE_HEADERS = new Set(["connection", "transfer-encoding", "keep-alive"]);
const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

export function signature(secret, timestamp, nonce, body) {
  return crypto.createHmac("sha256", secret).update(`${timestamp}.${nonce}.${body}`).digest("hex");
}

function safeEqualHex(a, b) {
  const x = Buffer.from(String(a), "utf8");
  const y = Buffer.from(String(b), "utf8");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("body too large"), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * @typedef {object} RelayOptions
 * @property {string} secret HMAC secret, at least 32 characters
 * @property {string[]} [allowedHosts] exact hostnames the relay may call
 * @property {(url: string, init: RequestInit) => Promise<Response>} [fetchImpl]
 * @property {number} [maxSkewMs]
 * @property {number} [timeoutMs]
 * @property {number} [maxBodyBytes]
 * @property {number} [maxResponseBytes]
 * @property {() => number} [now]
 * @property {(line: string) => void} [log]
 */

/** @param {RelayOptions} options */
export function createRelay({
  secret,
  allowedHosts = [],
  fetchImpl = fetch,
  maxSkewMs = 5 * 60 * 1000,
  timeoutMs = 20_000,
  maxBodyBytes = 1024 * 1024,
  maxResponseBytes = 2 * 1024 * 1024,
  now = Date.now,
  log = (line) => console.log(line),
}) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("RELAY_HMAC_SECRET must be at least 32 characters");
  }
  const hosts = new Set(allowedHosts.map((h) => h.trim().toLowerCase()).filter(Boolean));
  const seenNonces = new Map();

  function pruneNonces(t) {
    for (const [nonce, expires] of seenNonces) if (expires <= t) seenNonces.delete(nonce);
  }

  async function forward(res, payload) {
    let target;
    try {
      target = new URL(payload.url);
    } catch {
      return send(res, 400, { error: "invalid url" });
    }
    if (
      target.protocol !== "https:" ||
      target.username ||
      target.password ||
      (target.port && target.port !== "443")
    ) {
      return send(res, 400, { error: "only plain https on port 443 is allowed" });
    }
    if (!hosts.has(target.hostname.toLowerCase())) {
      log(`blocked host ${target.hostname}`);
      return send(res, 403, { error: "host not allowed" });
    }
    const method = String(payload.method || "POST").toUpperCase();
    if (!METHODS.has(method)) return send(res, 400, { error: "method not allowed" });

    const headers = {};
    for (const [k, v] of Object.entries(payload.headers || {})) {
      const name = k.toLowerCase();
      if (typeof v !== "string" || STRIP_REQUEST_HEADERS.has(name) || name.startsWith("x-relay-")) continue;
      headers[name] = v;
    }
    const hasBody = method !== "GET" && typeof payload.body === "string" && payload.body.length > 0;

    let upstream;
    try {
      upstream = await fetchImpl(target.toString(), {
        method,
        headers,
        body: hasBody ? payload.body : undefined,
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      log(`${method} ${target.hostname}${target.pathname} failed: ${err?.name || "error"}`);
      return send(res, 502, {
        error: err?.name === "TimeoutError" ? "upstream timeout" : "upstream unreachable",
      });
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > maxResponseBytes) return send(res, 502, { error: "upstream response too large" });
    const outHeaders = {};
    upstream.headers.forEach((v, k) => {
      if (!STRIP_RESPONSE_HEADERS.has(k)) outHeaders[k] = v;
    });
    log(`${method} ${target.hostname}${target.pathname} -> ${upstream.status}`);
    return send(res, 200, { status: upstream.status, headers: outHeaders, body: buf.toString("utf8") });
  }

  return http.createServer(async (req, res) => {
    try {
      if (req.method === "GET" && req.url === "/healthz") return send(res, 200, { ok: true });
      if (req.method !== "POST" || req.url !== "/forward") return send(res, 404, { error: "not found" });

      const raw = await readBody(req, maxBodyBytes);
      const timestamp = String(req.headers["x-relay-timestamp"] || "");
      const nonce = String(req.headers["x-relay-nonce"] || "");
      const given = String(req.headers["x-relay-signature"] || "");
      const t = now();

      if (!/^\d{10,16}$/.test(timestamp) || Math.abs(t - Number(timestamp)) > maxSkewMs) {
        return send(res, 401, { error: "stale or invalid timestamp" });
      }
      if (nonce.length < 16 || nonce.length > 128) return send(res, 401, { error: "invalid nonce" });
      if (!safeEqualHex(given, signature(secret, timestamp, nonce, raw))) {
        return send(res, 401, { error: "bad signature" });
      }
      pruneNonces(t);
      if (seenNonces.has(nonce)) return send(res, 409, { error: "replayed request" });
      seenNonces.set(nonce, t + maxSkewMs);

      let payload;
      try {
        payload = JSON.parse(raw);
      } catch {
        return send(res, 400, { error: "invalid json" });
      }
      return await forward(res, payload);
    } catch (err) {
      return send(res, err?.status || 500, { error: err?.status ? err.message : "internal error" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createRelay({
    secret: process.env.RELAY_HMAC_SECRET,
    allowedHosts: (process.env.RELAY_ALLOWED_HOSTS || "").split(","),
  });
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || "127.0.0.1";
  server.listen(port, host, () => console.log(`relay listening on ${host}:${port}`));
}
