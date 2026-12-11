import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sbiAesDecrypt, sbiAesEncrypt } from "../src/lib/sbi-epay/aes";
import {
  amountsMatch,
  buildSbiRequestPipe,
  buildSbiStatusQueryRequest,
  formatSbiAmount,
  isSbiSuccessStatus,
  parseSbiCallbackPipe,
  parseSbiVerificationPipe,
  sanitizeSbiPacketValue,
} from "../src/lib/sbi-epay/protocol";
import { doubleVerifySbiPayment } from "../src/lib/sbi-epay/verify";

const SAMPLE_KEY = "wImKoNvsqbSswM/bO0FT4A==";

describe("sbi-epay aes", () => {
  it("round-trips plaintext", () => {
    const plain = "1000003|DOM|IND|INR|942.82|Aarohan|https://example.com/ok|https://example.com/fail|SBIEPAY|ord1|user1|NB|ONLINE|ONLINE";
    const enc = sbiAesEncrypt(plain, SAMPLE_KEY);
    assert.ok(!enc.includes("\n"));
    assert.equal(sbiAesDecrypt(enc, SAMPLE_KEY), plain);
  });

  it("rejects short keys", () => {
    assert.throws(() => sbiAesEncrypt("x", "short"), /sbi_epay_key_too_short/);
  });
});

describe("sbi-epay protocol", () => {
  it("formats amounts with two decimals", () => {
    assert.equal(formatSbiAmount(942.8), "942.80");
    assert.equal(formatSbiAmount(100), "100.00");
  });

  it("compares amounts in paise", () => {
    assert.ok(amountsMatch(942.82, 942.82));
    assert.ok(amountsMatch(100, 100.0));
    assert.ok(!amountsMatch(942.82, 942.81));
  });

  it("sanitizes pipe-breaking characters", () => {
    assert.equal(sanitizeSbiPacketValue("a|b=c"), "a-b-c");
  });

  it("builds the official request pipe", () => {
    const pipe = buildSbiRequestPipe({
      merchantId: "1000003",
      amount: 942.82,
      successUrl: "https://example.com/ok",
      failUrl: "https://example.com/fail",
      orderId: "pay_abc",
      customerId: "user_1",
      otherDetails: "reg:xyz",
    });
    assert.equal(
      pipe,
      "1000003|DOM|IND|INR|942.82|reg:xyz|https://example.com/ok|https://example.com/fail|SBIEPAY|pay_abc|user_1|NB|ONLINE|ONLINE",
    );
  });

  it("parses official callback layout", () => {
    const parsed = parseSbiCallbackPipe(
      "pay_abc|ATRN123|SUCCESS|942.82|INR|NB|reg:xyz|OK|SBI|BANKREF|2026-12-11|IND|NA|1000003",
    );
    assert.equal(parsed.orderId, "pay_abc");
    assert.equal(parsed.status, "SUCCESS");
    assert.equal(parsed.sbiTransactionId, "ATRN123");
    assert.equal(parsed.amount, 942.82);
    assert.ok(isSbiSuccessStatus(parsed.status));
  });

  it("parses legacy callback layout", () => {
    const parsed = parseSbiCallbackPipe("pay_abc|SUCCESS|ATRN123|942.82|INR|other|2026-12-11||BANKREF|SBI||NB||1000003");
    assert.equal(parsed.orderId, "pay_abc");
    assert.equal(parsed.status, "SUCCESS");
    assert.equal(parsed.sbiTransactionId, "ATRN123");
  });

  it("builds status query request", () => {
    assert.equal(
      buildSbiStatusQueryRequest("1000003", "pay_abc", 942.82, "ATRN123"),
      "ATRN123|1000003|pay_abc|942.82",
    );
    assert.equal(buildSbiStatusQueryRequest("1000003", "pay_abc", 10, null), "|1000003|pay_abc|10.00");
  });

  it("parses verification format with merchant prefix", () => {
    const parsed = parseSbiVerificationPipe(
      "1000003|ATRN123|SUCCESS|IND|INR|other|pay_abc|942.82|OK",
      "pay_abc",
      942.82,
    );
    assert.equal(parsed.orderId, "pay_abc");
    assert.equal(parsed.status, "SUCCESS");
    assert.equal(parsed.amount, 942.82);
  });
});

describe("sbi-epay double verification", () => {
  it("rejects amount mismatches from the bank", async () => {
    const result = await doubleVerifySbiPayment({
      verificationUrl: "https://example.test/verify",
      aggregatorId: "SBIEPAY",
      merchantId: "1000003",
      orderId: "pay_abc",
      amount: 942.82,
      atrn: "ATRN",
      fetchImpl: async () =>
        new Response("1000003|ATRN|SUCCESS|IND|INR|x|pay_abc|1.00|OK", { status: 200 }),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "sbi_epay_amount_mismatch");
  });

  it("rejects order id mismatches", async () => {
    const result = await doubleVerifySbiPayment({
      verificationUrl: "https://example.test/verify",
      aggregatorId: "SBIEPAY",
      merchantId: "1000003",
      orderId: "pay_abc",
      amount: 100,
      fetchImpl: async () =>
        new Response("1000003|ATRN|SUCCESS|IND|INR|x|other_order|100.00|OK", { status: 200 }),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "sbi_epay_order_mismatch");
  });

  it("accepts a matching SUCCESS verification", async () => {
    const result = await doubleVerifySbiPayment({
      verificationUrl: "https://example.test/verify",
      aggregatorId: "SBIEPAY",
      merchantId: "1000003",
      orderId: "pay_abc",
      amount: 942.82,
      atrn: "ATRN123",
      fetchImpl: async () =>
        new Response("1000003|ATRN123|SUCCESS|IND|INR|x|pay_abc|942.82|OK", { status: 200 }),
    });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.payload.sbiTransactionId, "ATRN123");
  });
});
