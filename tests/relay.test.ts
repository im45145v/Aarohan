import assert from "node:assert/strict";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import crypto from "node:crypto";
import http from "node:http";
import { createRelay, signature } from "../relay/server.mjs";
import { callViaRelay } from "../functions/_shared/relay-client";

const SECRET = "s".repeat(40);

type Seen = { url: string; init: RequestInit }[];

async function start(opts: { allowedHosts?: string[]; now?: () => number } = {}) {
  const seen: Seen = [];
  const fakeFetch = async (url: string, init: RequestInit) => {
    seen.push({ url, init });
    return new Response('{"ok":true}', { status: 201, headers: { "x-bank": "yes" } });
  };
  const server = createRelay({
    secret: SECRET,
    allowedHosts: opts.allowedHosts ?? ["pg.bank.example"],
    fetchImpl: fakeFetch,
    now: opts.now,
    log: () => {},
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  return { seen, port, base: `http://127.0.0.1:${port}`, close: () => server.close() };
}

function rawPost(port: number, body: string, headers: Record<string, string>) {
  return new Promise<{ status: number; json: Record<string, unknown> }>((resolve, reject) => {
    const r = http.request({ host: "127.0.0.1", port, path: "/forward", method: "POST", headers }, (res) => {
      let text = "";
      res.on("data", (c) => (text += c));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, json: JSON.parse(text) }));
    });
    r.on("error", reject);
    r.end(body);
  });
}

function signed(body: string, ts = String(Date.now()), nonce = crypto.randomBytes(16).toString("hex")) {
  return {
    "x-relay-timestamp": ts,
    "x-relay-nonce": nonce,
    "x-relay-signature": signature(SECRET, ts, nonce, body),
  };
}

test("rejects a short secret", () => {
  assert.throws(() => createRelay({ secret: "short" }), /32 characters/);
});

test("forwards a signed request to an allowed host", async () => {
  const s = await start();
  try {
    const res = await callViaRelay(
      {
        url: "https://pg.bank.example/v1/status?id=1",
        method: "POST",
        headers: { "x-api": "k" },
        body: "a=1",
      },
      { relayUrl: s.base, secret: SECRET },
    );
    assert.equal(res.status, 201);
    assert.equal(res.body, '{"ok":true}');
    assert.equal(res.headers["x-bank"], "yes");
    assert.equal(s.seen.length, 1);
    assert.equal(s.seen[0].url, "https://pg.bank.example/v1/status?id=1");
    assert.equal((s.seen[0].init.headers as Record<string, string>)["x-api"], "k");
    assert.equal(s.seen[0].init.redirect, "manual");
  } finally {
    s.close();
  }
});

test("blocks hosts that are not allowlisted, and everything when the list is empty", async () => {
  for (const allowedHosts of [["pg.bank.example"], []]) {
    const s = await start({ allowedHosts });
    try {
      await assert.rejects(
        callViaRelay({ url: "https://evil.example/x" }, { relayUrl: s.base, secret: SECRET }),
        /403/,
      );
      assert.equal(s.seen.length, 0);
    } finally {
      s.close();
    }
  }
});

test("only plain https on 443 with no credentials is forwarded", async () => {
  const s = await start();
  try {
    for (const url of [
      "http://pg.bank.example/x",
      "https://pg.bank.example:8443/x",
      "https://user:pw@pg.bank.example/x",
    ]) {
      await assert.rejects(callViaRelay({ url }, { relayUrl: s.base, secret: SECRET }), /400/);
    }
    assert.equal(s.seen.length, 0);
  } finally {
    s.close();
  }
});

test("rejects a bad signature, a stale timestamp and a replay", async () => {
  const s = await start();
  try {
    const body = JSON.stringify({ url: "https://pg.bank.example/x", method: "POST", body: "" });

    const bad = await rawPost(s.port, body, { ...signed(body), "x-relay-signature": "0".repeat(64) });
    assert.equal(bad.status, 401);

    const old = await rawPost(s.port, body, signed(body, String(Date.now() - 10 * 60 * 1000)));
    assert.equal(old.status, 401);

    const headers = signed(body);
    assert.equal((await rawPost(s.port, body, headers)).status, 200);
    assert.equal((await rawPost(s.port, body, headers)).status, 409);

    // Tampering with the body invalidates the signature.
    const tampered = body.replace("/x", "/y");
    assert.equal((await rawPost(s.port, tampered, signed(body))).status, 401);
    assert.equal(s.seen.length, 1);
  } finally {
    s.close();
  }
});

test("healthz works without auth and unknown routes 404", async () => {
  const s = await start();
  try {
    const ok = await fetch(`${s.base}/healthz`);
    assert.equal(ok.status, 200);
    assert.equal((await fetch(`${s.base}/nope`)).status, 404);
    assert.equal((await fetch(`${s.base}/forward`)).status, 404);
  } finally {
    s.close();
  }
});

test("client refuses a non-https relay URL for remote hosts", async () => {
  await assert.rejects(
    callViaRelay({ url: "https://pg.bank.example/x" }, { relayUrl: "http://relay.example", secret: SECRET }),
    /must be https/,
  );
});
