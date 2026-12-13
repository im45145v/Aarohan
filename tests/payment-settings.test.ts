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
  it("accepts an SBI ePay payload", () => {
    const result = validatePaymentSettingsInput({
      upiId: "",
      payeeName: "Aarohan Committee",
      amount: 942.82,
      activeMode: "sbi_epay",
      sbiEpayEnabled: true,
      razorpayEnabled: false,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.activeMode, "sbi_epay");
      assert.equal(result.value.sbiEpayEnabled, true);
      assert.equal(result.value.razorpayEnabled, false);
      assert.equal(result.value.amount, 942.82);
    }
  });

  it("defaults to sbi_epay when mode omitted", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: 100,
    });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.activeMode, "sbi_epay");
  });

  it("rejects deprecated manual_upi activation", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: 100,
      activeMode: "manual_upi",
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "mode_deprecated");
  });

  it("rejects deprecated razorpay activation", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: 100,
      activeMode: "razorpay",
      razorpayEnabled: true,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.error === "mode_deprecated" || result.error === "razorpay_deprecated");
  });

  it("rejects turning razorpayEnabled back on", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: 100,
      activeMode: "sbi_epay",
      razorpayEnabled: true,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "razorpay_deprecated");
  });

  it("rejects sbi_epay when the switch is off", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: 100,
      activeMode: "sbi_epay",
      sbiEpayEnabled: false,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "sbi_epay_disabled");
  });

  it("rejects non-positive amounts", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: 0,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "invalid_amount");
  });

  it("rejects missing payee name", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "  ",
      amount: 100,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "payee_required");
  });

  it("parses amount from a numeric string", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: "942.82",
    });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.amount, 942.82);
  });

  it("accepts optional instructions and stored UPI fields", () => {
    const result = validatePaymentSettingsInput({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: 100,
      instructions: "You will be redirected to SBI ePay.",
      upiNote: "Aarohan 3.0",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.instructions, "You will be redirected to SBI ePay.");
      assert.equal(result.value.upiNote, "Aarohan 3.0");
      assert.equal(result.value.upiId, "fest@okaxis");
    }
  });

  it("rejects oversized instructions", () => {
    const result = validatePaymentSettingsInput({
      payeeName: "Committee",
      amount: 100,
      instructions: "x".repeat(513),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "instructions_too_long");
  });
});
