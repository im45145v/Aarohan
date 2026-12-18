import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { codeMatches, DEFAULT_TEST_OTP, isTestEmail, parseTestEmails, testOtp } from "../src/lib/test-login";

describe("test-login helpers", () => {
  const list = parseTestEmails(" A@x.com, b@x.com ,,C@x.com ");

  it("parses and lowercases the allowlist", () => assert.deepEqual(list, ["a@x.com", "b@x.com", "c@x.com"]));
  it("is empty when unset, so nobody gets a fixed code", () => {
    assert.deepEqual(parseTestEmails(undefined), []);
    assert.ok(!isTestEmail("a@x.com", []));
  });
  it("matches only allowlisted emails, ignoring case and spaces", () => {
    assert.ok(isTestEmail(" A@X.com ", list));
    assert.ok(!isTestEmail("d@x.com", list));
    assert.ok(!isTestEmail(undefined, list));
  });
  it("defaults the code to 676767 and ignores a malformed override", () => {
    assert.equal(DEFAULT_TEST_OTP, "676767");
    assert.equal(testOtp(undefined), "676767");
    assert.equal(testOtp("12ab"), "676767");
    assert.equal(testOtp("424242"), "424242");
  });
  it("accepts only the exact code", () => {
    assert.ok(codeMatches("676767", "676767"));
    assert.ok(codeMatches(" 676767 ", "676767"));
    assert.ok(!codeMatches("676768", "676767"));
    assert.ok(!codeMatches("67676", "676767"));
    assert.ok(!codeMatches(676767, "676767"));
  });
});
