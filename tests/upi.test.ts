import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildUpiPayUrl, canBuildUpiPayUrl } from "../src/lib/upi";

describe("buildUpiPayUrl", () => {
  it("builds a pay link from settings fields", () => {
    const url = buildUpiPayUrl({
      upiId: "fest@okaxis",
      payeeName: "Aarohan Committee",
      amount: 942.82,
    });
    assert.ok(url.startsWith("upi://pay?"));
    assert.ok(url.includes("pa=fest%40okaxis"));
    assert.ok(url.includes("pn=Aarohan+Committee") || url.includes("pn=Aarohan%20Committee"));
    assert.ok(url.includes("am=942.82"));
    assert.ok(url.includes("cu=INR"));
  });

  it("includes an optional transaction note", () => {
    const url = buildUpiPayUrl({
      upiId: "fest@okaxis",
      payeeName: "Committee",
      amount: 100,
      note: "Aarohan 3.0",
    });
    assert.ok(url.includes("tn="));
    assert.ok(url.includes("Aarohan"));
  });
});

describe("canBuildUpiPayUrl", () => {
  it("requires upi id, payee and positive amount", () => {
    assert.equal(canBuildUpiPayUrl({ upiId: "a@b", payeeName: "X", amount: 10 }), true);
    assert.equal(canBuildUpiPayUrl({ upiId: "", payeeName: "X", amount: 10 }), false);
    assert.equal(canBuildUpiPayUrl({ upiId: "a@b", payeeName: "", amount: 10 }), false);
    assert.equal(canBuildUpiPayUrl({ upiId: "a@b", payeeName: "X", amount: 0 }), false);
  });
});
