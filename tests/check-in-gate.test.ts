import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canMarkCheckIn, isPaymentVerifiedForCheckIn } from "../src/lib/check-in-gate";

describe("isPaymentVerifiedForCheckIn", () => {
  it("accepts only verified", () => {
    assert.equal(isPaymentVerifiedForCheckIn("verified"), true);
  });

  it("rejects unpaid and in-review statuses", () => {
    assert.equal(isPaymentVerifiedForCheckIn("pending"), false);
    assert.equal(isPaymentVerifiedForCheckIn("pending_review"), false);
    assert.equal(isPaymentVerifiedForCheckIn("duplicate_flagged"), false);
    assert.equal(isPaymentVerifiedForCheckIn("rejected"), false);
    assert.equal(isPaymentVerifiedForCheckIn(null), false);
    assert.equal(isPaymentVerifiedForCheckIn(undefined), false);
  });

  it("rejects legacy submitted label (never a real payment status)", () => {
    assert.equal(isPaymentVerifiedForCheckIn("submitted"), false);
  });
});

describe("canMarkCheckIn", () => {
  it("allows approved + verified + not yet checked in", () => {
    assert.equal(
      canMarkCheckIn({
        registrationStatus: "approved",
        paymentStatus: "verified",
        checkedIn: false,
      }),
      true,
    );
  });

  it("blocks unpaid approved registrations", () => {
    assert.equal(
      canMarkCheckIn({
        registrationStatus: "approved",
        paymentStatus: "pending_review",
        checkedIn: false,
      }),
      false,
    );
  });

  it("blocks pending registrations even when paid", () => {
    assert.equal(
      canMarkCheckIn({
        registrationStatus: "pending",
        paymentStatus: "verified",
        checkedIn: false,
      }),
      false,
    );
  });

  it("blocks already checked-in participants", () => {
    assert.equal(
      canMarkCheckIn({
        registrationStatus: "approved",
        paymentStatus: "verified",
        checkedIn: true,
      }),
      false,
    );
  });
});
