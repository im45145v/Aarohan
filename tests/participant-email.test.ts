import assert from "node:assert/strict";
import { test } from "node:test";
import { pageUrlFromSite } from "@/lib/approval-email";
import {
  paymentEmailNotice,
  paymentRejectedEmail,
  paymentVerifiedEmail,
  registerEditUrlFromSite,
  rejectionEmail,
  rejectionEmailNotice,
  shouldEmailPayment,
  shouldEmailRejection,
} from "@/lib/participant-email";

const base = {
  name: "Asha\nRao",
  linkUrl: "https://aarohan.example/dashboard",
  committeeEmail: "committee@example.com",
};

test("rejection email is sent only the first time a registration is rejected", () => {
  assert.equal(shouldEmailRejection("pending", "rejected"), true);
  assert.equal(shouldEmailRejection("approved", "rejected"), true);
  assert.equal(shouldEmailRejection("rejected", "rejected"), false);
  assert.equal(shouldEmailRejection("pending", "approved"), false);
});

test("rejection email points at the edit form and leaves out private fields", () => {
  const message = rejectionEmail({ ...base, linkUrl: "https://aarohan.example/register?edit=1" });
  assert.equal(message.subject, "Your Aarohan 3.0 registration was not approved");
  assert.match(message.content, /^Hello Asha Rao,/);
  assert.match(message.content, /was not approved/);
  assert.match(message.content, /https:\/\/aarohan\.example\/register\?edit=1/);
  assert.equal(message.replyToEmail, "committee@example.com");
  assert.doesNotMatch(message.content, /phone|roll|gender/i);
});

test("payment email is sent when the review status actually changes", () => {
  assert.equal(shouldEmailPayment("pending_review", "verified"), true);
  assert.equal(shouldEmailPayment("pending_review", "rejected"), true);
  assert.equal(shouldEmailPayment("rejected", "verified"), true);
  assert.equal(shouldEmailPayment("verified", "verified"), false);
  assert.equal(shouldEmailPayment("rejected", "rejected"), false);
});

test("a confirmed payment email links to the dashboard", () => {
  const message = paymentVerifiedEmail(base);
  assert.equal(message.subject, "Your Aarohan 3.0 payment is confirmed");
  assert.match(message.content, /is confirmed/);
  assert.match(message.content, /https:\/\/aarohan\.example\/dashboard/);
  assert.doesNotMatch(message.content, /asha@example.com|phone|gender/i);
});

test("a rejected payment email includes the reason and no extra personal data", () => {
  const message = paymentRejectedEmail({
    ...base,
    linkUrl: "",
    reason: "UTR does not match\nthe amount",
  });
  assert.match(message.content, /was not accepted/);
  assert.match(message.content, /Reason: UTR does not match the amount/);
  assert.match(message.content, /Sign in on the Aarohan website/);
  assert.doesNotMatch(message.content, /https:\/\//);
  assert.equal(message.replyToEmail, "committee@example.com");
});

test("edit link is only built from an http(s) site URL", () => {
  assert.equal(
    registerEditUrlFromSite("https://aarohan.example/"),
    "https://aarohan.example/register?edit=1",
  );
  assert.equal(registerEditUrlFromSite("javascript:alert(1)"), "");
  assert.equal(pageUrlFromSite("https://aarohan.example", "//evil.example"), "");
});

test("staff notices distinguish a sent email from a failed one", () => {
  assert.match(rejectionEmailNotice(true), /on its way/);
  assert.match(rejectionEmailNotice(false), /could not be sent/);
  assert.equal(rejectionEmailNotice(null), "");
  assert.match(paymentEmailNotice("verify", true), /Verified/);
  assert.match(paymentEmailNotice("reject", false), /could not be sent/);
  assert.equal(paymentEmailNotice("verify", null), "");
});
