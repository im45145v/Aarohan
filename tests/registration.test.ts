import assert from "node:assert/strict";
import { test } from "node:test";
import { CONSENT_VERSION } from "@/data/consent";
import { SPORT_EVENTS } from "@/data/sports";
import { validateRegistrationInput } from "@/lib/registration";
import { registrationPermissions } from "@/lib/appwrite/permissions";

const good = {
  collegeId: "ranchi",
  gender: "female",
  sports: [SPORT_EVENTS[0].id, SPORT_EVENTS[0].id],
  consentProcessing: true,
  consentPublish: false,
  consentMarketing: false,
  consentVersion: CONSENT_VERSION,
};

test("accepts a valid registration and de-duplicates sports", () => {
  const r = validateRegistrationInput(good);
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.value.sports.length, 1);
});

test("all five IIMs can register", async () => {
  const { COLLEGES } = await import("@/data/colleges");
  assert.equal(COLLEGES.length, 5);
  for (const c of COLLEGES) assert.ok(validateRegistrationInput({ ...good, collegeId: c.slug }).ok, c.slug);
});

test("rejects missing processing consent, stale version, bad college, bad sport, empty sports", () => {
  const err = (patch: object) => {
    const r = validateRegistrationInput({ ...good, ...patch });
    return r.ok ? "ok" : r.error;
  };
  assert.equal(err({ consentProcessing: false }), "consent_required");
  assert.equal(err({ consentVersion: "1999-01-01" }), "stale_consent_version");
  assert.equal(err({ collegeId: "nope" }), "invalid_college");
  assert.equal(err({ sports: ["quidditch"] }), "invalid_sport");
  assert.equal(err({ sports: [] }), "no_sports");
  assert.equal(err({ gender: "x" }), "invalid_gender");
  assert.equal(validateRegistrationInput(null).ok, false);
});

test("optional consents are never inferred as true", () => {
  const r = validateRegistrationInput({ ...good, consentPublish: "yes", consentMarketing: 1 });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.consentPublish, false);
    assert.equal(r.value.consentMarketing, false);
  }
});

test("registration permissions: user read, college POC team read, admins; no user write", () => {
  const perms = registrationPermissions("user123", "ranchi");
  assert.ok(
    perms.some((p) => p.includes('read(user("user123"))')) || perms.some((p) => p.includes("user123")),
  );
  assert.ok(perms.some((p) => p.includes("poc-ranchi")));
  assert.ok(perms.some((p) => p.includes("admins")));
  assert.ok(!perms.some((p) => p.startsWith("update(") && p.includes("user123")));
});
