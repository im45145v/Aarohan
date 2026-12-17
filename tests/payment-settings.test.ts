import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidUpiId, validatePaymentSettingsInput } from "../src/lib/payment-settings";

describe("isValidUpiId", () => {
  it("accepts common VPA shapes", () => {
    assert.ok(isValidUpiId("fest@okaxis"));
    assert.ok(isValidUpiId("aarohan.committee@upi"));
    assert.ok(isValidUpiId("name_123@ybl"));
  });

  it("rejects empty or malformed IDs", () => {
    assert.ok(!isValidUpiId(""));
    assert.ok(!isValidUpiId("no-at-sign"));
    assert.ok(!isValidUpiId("@bank"));
    assert.ok(!isValidUpiId("name@"));
    assert.ok(!isValidUpiId("name @bank"));
  });
});

describe("validatePaymentSettingsInput", () => {
  it("accepts a complete manual UPI payload", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Aarohan Committee",
      amount: 942.82,
      activeMode: "manual_upi",
      razorpayEnabled: false,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.upiId, "fest@okaxis");
      assert.equal(result.value.payeeName, "Aarohan Committee");
      assert.equal(result.value.amount, 942.82);
    }
  });

  it("requires UPI ID for manual_upi", () => {
    const result = validatePaymentSettingsInput({
      upiId: "",
      payeeName: "Committee",
      amount: 100,
      activeMode: "manual_upi",
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "upi_required");
  });

  it("rejects non-positive amounts", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: 0,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "invalid_amount");
  });

  it("rejects missing payee name", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "  ",
      amount: 100,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "payee_required");
  });

  it("parses amount from a numeric string", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: "942.82",
    });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.amount, 942.82);
  });

  it("accepts optional instructions and upi note", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: 100,
      instructions: "Submit the 12-digit UTR from your bank app.",
      upiNote: "Aarohan 3.0",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.instructions, "Submit the 12-digit UTR from your bank app.");
      assert.equal(result.value.upiNote, "Aarohan 3.0");
    }
  });

  it("rejects oversized instructions", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: 100,
      instructions: "x".repeat(513),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "instructions_too_long");
  });
});

describe("bank gateway mode", () => {
  it("accepts bank_gateway without a UPI ID", async () => {
    const { validatePaymentSettingsInput } = await import("../src/lib/payment-settings");
    const r = validatePaymentSettingsInput({
      activeMode: "bank_gateway",
      payeeName: "Aarohan",
      amount: 942.82,
    });
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.value.activeMode, "bank_gateway");
  });
});
