import assert from "node:assert/strict";
import { test } from "node:test";
import { COLLEGES } from "@/data/colleges";
import { SPORT_EVENTS, SPORT_EVENT_IDS, isSportAllowed, sportsForGender } from "@/data/sports";
import { registrationPermissions } from "@/lib/appwrite/permissions";
import {
  canUpdateRegistration,
  clampRegistrationDraft,
  inspectPhoneInput,
  normalizePhone,
  phoneFieldMessage,
  validateRegistrationInput,
} from "@/lib/registration";

const good = {
  name: "Test Participant",
  rollNo: "2025B042",
  phone: "98765 43210",
  email: "Test@Example.com",
  collegeId: "ranchi",
  gender: "female",
  sports: ["badminton-women", "chess"],
};

const err = (patch: object) => {
  const r = validateRegistrationInput({ ...good, ...patch });
  return r.ok ? "ok" : r.error;
};

test("accepts a valid registration and normalises phone and email", () => {
  const r = validateRegistrationInput({ ...good, sports: ["chess", "chess", "futsal-women"] });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.phone, "9876543210");
    assert.equal(r.value.email, "test@example.com");
    assert.deepEqual(r.value.sports, ["chess", "futsal-women"]);
  }
});

test("all five IIMs can register", () => {
  assert.equal(COLLEGES.length, 5);
  for (const c of COLLEGES) assert.ok(validateRegistrationInput({ ...good, collegeId: c.slug }).ok, c.slug);
});

test("required fields", () => {
  assert.equal(err({ name: " " }), "invalid_name");
  assert.equal(err({ rollNo: "" }), "invalid_roll_no");
  assert.equal(err({ phone: "12345" }), "invalid_phone");
  assert.equal(err({ email: "not-an-email" }), "invalid_email");
  assert.equal(err({ collegeId: "nope" }), "invalid_college");
  assert.equal(err({ gender: "other" }), "invalid_gender");
  assert.equal(err({ sports: [] }), "no_sports");
  assert.equal(err({ sports: ["quidditch"] }), "invalid_sport");
  assert.equal(validateRegistrationInput(null).ok, false);
  assert.equal(validateRegistrationInput([]).ok, false);
});

test("rejects markup and control characters in name", () => {
  assert.equal(err({ name: "<script>alert(1)</script>" }), "invalid_name");
  assert.equal(err({ name: "Ann\u0000a" }), "invalid_name");
  assert.equal(err({ name: "A1 Runner" }), "invalid_name");
  assert.equal(err({ name: "O'Brien-Smith" }), "ok");
});

test("phone formats", () => {
  assert.equal(normalizePhone("+91 98765-43210"), "9876543210");
  assert.equal(normalizePhone("09876543210"), "9876543210");
  assert.equal(normalizePhone("919876543210"), "9876543210");
  assert.equal(normalizePhone("5876543210"), null);
  assert.equal(normalizePhone("98765432"), null);
  assert.equal(normalizePhone("98765abc10"), null);
  assert.equal(normalizePhone("+1 9876543210"), null);
});

test("live phone inspection warns on letters immediately", () => {
  assert.equal(inspectPhoneInput("hello").issue, "invalid_chars");
  assert.equal(inspectPhoneInput("98ab").issue, "invalid_chars");
  assert.equal(inspectPhoneInput("98765").issue, "incomplete");
  assert.equal(inspectPhoneInput("5876543210").issue, "bad_start");
  assert.equal(inspectPhoneInput("987654321098").issue, "too_long");
  assert.equal(inspectPhoneInput("9876543210").issue, "ok");
  assert.equal(inspectPhoneInput("+91 98765 43210").issue, "ok");

  // Soft: incomplete digits do not error until blur/submit.
  assert.equal(phoneFieldMessage("98", { touched: false, submitAttempted: false }), null);
  assert.match(
    phoneFieldMessage("ab", { touched: false, submitAttempted: false }) ?? "",
    /digits only/i,
  );
  assert.match(
    phoneFieldMessage("98", { touched: true, submitAttempted: false }) ?? "",
    /10-digit/i,
  );
});

test("clampRegistrationDraft drops unknown sports and caps length", () => {
  const clamped = clampRegistrationDraft({
    name: "A".repeat(200),
    rollNo: "r".repeat(80),
    phone: "9".repeat(40),
    collegeId: "not-a-college",
    gender: "alien" as never,
    sports: ["chess", "quidditch", "chess"],
  });
  assert.equal(clamped.name.length, 100);
  assert.equal(clamped.rollNo.length, 32);
  assert.equal(clamped.phone.length, 20);
  assert.equal(clamped.collegeId, "");
  assert.equal(clamped.gender, "");
  assert.deepEqual(clamped.sports, ["chess"]);
});

test("men see men's and open events; women see women's and open events", () => {
  const men = sportsForGender("male").map((s) => s.id);
  const women = sportsForGender("female").map((s) => s.id);
  const open = ["athletics", "chess", "lawn-tennis", "table-tennis"];
  assert.deepEqual(
    men.filter((id) => !open.includes(id)).sort(),
    [
      "badminton-men",
      "basketball-men",
      "cricket-men",
      "football-men",
      "throwball-men",
      "volleyball-men",
    ].sort(),
  );
  assert.deepEqual(
    women.filter((id) => !open.includes(id)).sort(),
    ["badminton-women", "basketball-women", "futsal-women", "throwball-women", "volleyball-women"].sort(),
  );
  for (const id of open) assert.ok(men.includes(id) && women.includes(id), id);
  assert.equal(SPORT_EVENT_IDS.length, 15);
  assert.equal(SPORT_EVENTS.filter((s) => s.gender === "open").length, 4);
});

test("a sport outside the gender's list is rejected server-side", () => {
  assert.equal(err({ gender: "female", sports: ["cricket-men"] }), "sport_not_allowed_for_gender");
  assert.equal(err({ gender: "male", sports: ["futsal-women", "chess"] }), "sport_not_allowed_for_gender");
  assert.ok(isSportAllowed("athletics", "male") && isSportAllowed("athletics", "female"));
  assert.equal(err({ gender: "male", sports: ["cricket-men", "chess"] }), "ok");
});

test("a registration can be corrected until it is approved", () => {
  assert.equal(canUpdateRegistration("pending"), true);
  assert.equal(canUpdateRegistration("rejected"), true);
  assert.equal(canUpdateRegistration("approved"), false);
  assert.equal(canUpdateRegistration(undefined), false);
});

test("registration permissions: user read, college POC team read, admins; no user write", () => {
  const perms = registrationPermissions("user123", "ranchi");
  assert.ok(perms.some((p) => p.includes("user123")));
  assert.ok(perms.some((p) => p.includes("poc-ranchi")));
  assert.ok(perms.some((p) => p.includes("admins")));
  assert.ok(!perms.some((p) => p.startsWith("update(") && p.includes("user123")));
});
