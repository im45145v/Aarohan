import { describe, it } from "node:test";
import assert from "node:assert/strict";

/**
 * Payment flow validation tests.
 * These cover UTR format validation and payment status transitions.
 * Run: npm test
 */

describe("UTR validation", () => {
  const UTR_PATTERN = /^[0-9]{12}$/;

  function isValidUtr(utr: string): boolean {
    return UTR_PATTERN.test(utr.trim());
  }

  it("accepts valid 12-digit UTR", () => {
    assert.ok(isValidUtr("123456789012"));
    assert.ok(isValidUtr("000000000000"));
    assert.ok(isValidUtr("999999999999"));
  });

  it("rejects UTR with wrong length", () => {
    assert.ok(!isValidUtr("12345678901")); // 11 digits
    assert.ok(!isValidUtr("1234567890123")); // 13 digits
    assert.ok(!isValidUtr("")); // empty
  });

  it("rejects UTR with non-numeric characters", () => {
    assert.ok(!isValidUtr("12345678901A"));
    assert.ok(!isValidUtr("abcdefghijkl"));
    assert.ok(!isValidUtr("123-456-7890"));
    assert.ok(!isValidUtr("123 456 789 012"));
  });

  it("handles whitespace trimming", () => {
    assert.ok(isValidUtr("  123456789012  "));
    assert.ok(isValidUtr("\t123456789012\n"));
  });
});

describe("Payment status transitions", () => {
  type PaymentStatus =
    | "pending"
    | "pending_review"
    | "duplicate_flagged"
    | "verified"
    | "rejected"
    | "failed"
    | "refunded";

  function canSubmitUtr(status: PaymentStatus): boolean {
    return status === "pending" || status === "rejected";
  }

  function canReview(status: PaymentStatus): boolean {
    return status === "pending_review" || status === "duplicate_flagged";
  }

  it("allows UTR submission when pending", () => {
    assert.ok(canSubmitUtr("pending"));
  });

  it("allows UTR resubmission after rejection", () => {
    assert.ok(canSubmitUtr("rejected"));
  });

  it("blocks UTR submission when under review", () => {
    assert.ok(!canSubmitUtr("pending_review"));
    assert.ok(!canSubmitUtr("duplicate_flagged"));
  });

  it("blocks UTR submission when verified", () => {
    assert.ok(!canSubmitUtr("verified"));
  });

  it("allows review for pending_review status", () => {
    assert.ok(canReview("pending_review"));
  });

  it("allows review for duplicate_flagged status", () => {
    assert.ok(canReview("duplicate_flagged"));
  });

  it("blocks review for verified payments", () => {
    assert.ok(!canReview("verified"));
  });

  it("blocks review for rejected payments", () => {
    assert.ok(!canReview("rejected"));
  });
});

describe("Duplicate detection", () => {
  interface Payment {
    id: string;
    registrationId: string;
    utr: string | null;
  }

  function findDuplicates(payments: Payment[], currentRegId: string, utr: string): Payment[] {
    return payments.filter((p) => p.utr === utr && p.registrationId !== currentRegId);
  }

  it("detects duplicate UTR from different registration", () => {
    const payments: Payment[] = [
      { id: "p1", registrationId: "r1", utr: "123456789012" },
      { id: "p2", registrationId: "r2", utr: "123456789012" },
    ];

    const duplicates = findDuplicates(payments, "r3", "123456789012");
    assert.equal(duplicates.length, 2);
  });

  it("ignores same registration's payment", () => {
    const payments: Payment[] = [
      { id: "p1", registrationId: "r1", utr: "123456789012" },
    ];

    const duplicates = findDuplicates(payments, "r1", "123456789012");
    assert.equal(duplicates.length, 0);
  });

  it("finds no duplicates when UTR is unique", () => {
    const payments: Payment[] = [
      { id: "p1", registrationId: "r1", utr: "111111111111" },
      { id: "p2", registrationId: "r2", utr: "222222222222" },
    ];

    const duplicates = findDuplicates(payments, "r3", "333333333333");
    assert.equal(duplicates.length, 0);
  });

  it("handles null UTRs", () => {
    const payments: Payment[] = [
      { id: "p1", registrationId: "r1", utr: null },
      { id: "p2", registrationId: "r2", utr: "123456789012" },
    ];

    const duplicates = findDuplicates(payments, "r3", "123456789012");
    assert.equal(duplicates.length, 1);
    assert.equal(duplicates[0].id, "p2");
  });
});
