import assert from "node:assert/strict";
import { test } from "node:test";
import {
  approvalEmailBody,
  approvalEmailMessage,
  approvalEmailSubject,
  approvalResultNotice,
  dashboardUrlFromSite,
  shouldEmailApproval,
} from "@/lib/approval-email";

const input = {
  name: "Asha Rao",
  collegeName: "IIM Ranchi",
  sports: ["badminton-women", "chess"],
  dashboardUrl: "https://aarohan.example/dashboard",
  committeeEmail: "committee@example.com",
};

test("approval email is sent only when status first becomes approved", () => {
  assert.equal(shouldEmailApproval("pending", "approved"), true);
  assert.equal(shouldEmailApproval("rejected", "approved"), true);
  assert.equal(shouldEmailApproval("approved", "approved"), false);
  assert.equal(shouldEmailApproval("pending", "rejected"), false);
  assert.equal(shouldEmailApproval(undefined, "approved"), true);
});

test("approval email names the participant, college, events and dashboard", () => {
  const body = approvalEmailBody({ ...input, name: "Asha\nRao" });
  assert.equal(approvalEmailSubject(), "Your Aarohan 3.0 registration is approved");
  assert.match(body, /^Hello Asha Rao,/);
  assert.match(body, /College: IIM Ranchi/);
  assert.match(body, /- Badminton · Women/);
  assert.match(body, /- Chess · Team/);
  assert.match(body, /25–27 December 2026/);
  assert.match(body, /Khelgaon Sports Complex, Ranchi/);
  assert.match(body, /https:\/\/aarohan\.example\/dashboard/);
  assert.match(body, /committee@example.com/);
  assert.match(body, /IIM Ranchi Sports Committee$/);
  assert.doesNotMatch(body, /phone|roll|gender/i);
});

test("approval email stays usable without a name, site URL or committee address", () => {
  const body = approvalEmailBody({
    name: "  ",
    collegeName: "",
    sports: [],
    dashboardUrl: "",
    committeeEmail: "",
  });
  assert.match(body, /^Hello,/);
  assert.match(body, /College: your college/);
  assert.match(body, /- None listed/);
  assert.match(body, /Sign in on the Aarohan website for your QR pass and payment/);
  assert.doesNotMatch(body, /Questions\?/);
});

test("dashboard link is only built from an http(s) site URL", () => {
  assert.equal(dashboardUrlFromSite("https://aarohan.example/"), "https://aarohan.example/dashboard");
  assert.equal(dashboardUrlFromSite("http://localhost:3000"), "http://localhost:3000/dashboard");
  assert.equal(dashboardUrlFromSite(""), "");
  assert.equal(dashboardUrlFromSite("javascript:alert(1)"), "");
});

test("messaging payload replies to the committee and does not put the recipient in the body", () => {
  const message = approvalEmailMessage(input, "asha@example.com", "msg-1");
  assert.deepEqual(message.emails, ["asha@example.com"]);
  assert.equal(message.html, false);
  assert.equal(message.replyToEmail, "committee@example.com");
  assert.equal(message.replyToName, "IIM Ranchi Sports Committee");
  assert.equal(message.subject, approvalEmailSubject());
  assert.doesNotMatch(message.content, /asha@example.com/);
});

test("messaging payload omits reply-to when the committee address is blank", () => {
  const message = approvalEmailMessage({ ...input, committeeEmail: "  \n" }, "asha@example.com", "msg-2");
  assert.equal(message.replyToEmail, undefined);
  assert.equal(message.replyToName, undefined);
});

test("staff notice distinguishes a sent email from a failed one", () => {
  assert.match(approvalResultNotice(true), /on its way/);
  assert.match(approvalResultNotice(false), /could not be sent/);
  assert.equal(approvalResultNotice(null), "");
});
