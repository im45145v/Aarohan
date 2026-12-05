import assert from "node:assert/strict";
import { test } from "node:test";
import { validateEventResults, draftToResultRows, groupResultsByEvent } from "@/lib/appwrite/results";
import type { EventResultDraft } from "@/lib/appwrite/results";
import type { ResultRow } from "@/lib/appwrite/types";

test("validation: allows different colleges per medal", () => {
  const drafts: EventResultDraft[] = [
    {
      eventId: "badminton-men",
      gold: "ranchi",
      silver: "guwahati",
      bronze: "raipur",
    },
  ];
  
  const errors = validateEventResults(drafts);
  assert.equal(errors.length, 0);
});

test("validation: rejects same college winning multiple medals", () => {
  const drafts: EventResultDraft[] = [
    {
      eventId: "badminton-men",
      gold: "ranchi",
      silver: "ranchi",
      bronze: "guwahati",
    },
  ];
  
  const errors = validateEventResults(drafts);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].eventId, "badminton-men");
  assert.match(errors[0].message, /one medal per event/i);
});

test("validation: allows partial results (some medals null)", () => {
  const drafts: EventResultDraft[] = [
    {
      eventId: "chess",
      gold: "sambalpur",
      silver: null,
      bronze: "bodh-gaya",
    },
  ];
  
  const errors = validateEventResults(drafts);
  assert.equal(errors.length, 0);
});

test("validation: allows all medals null (no results yet)", () => {
  const drafts: EventResultDraft[] = [
    {
      eventId: "athletics",
      gold: null,
      silver: null,
      bronze: null,
    },
  ];
  
  const errors = validateEventResults(drafts);
  assert.equal(errors.length, 0);
});

test("draftToResultRows: converts full draft correctly", () => {
  const draft: EventResultDraft = {
    eventId: "football-men",
    gold: "ranchi",
    silver: "guwahati",
    bronze: "raipur",
  };
  
  const rows = draftToResultRows(draft, true);
  
  assert.equal(rows.length, 3);
  assert.equal(rows.find((r) => r.medal === "gold")?.collegeId, "ranchi");
  assert.equal(rows.find((r) => r.medal === "silver")?.collegeId, "guwahati");
  assert.equal(rows.find((r) => r.medal === "bronze")?.collegeId, "raipur");
  assert.ok(rows.every((r) => r.published === true));
});

test("draftToResultRows: handles partial results", () => {
  const draft: EventResultDraft = {
    eventId: "volleyball-women",
    gold: "sambalpur",
    silver: null,
    bronze: "bodh-gaya",
  };
  
  const rows = draftToResultRows(draft, false);
  
  assert.equal(rows.length, 2);
  assert.equal(rows.find((r) => r.medal === "gold")?.collegeId, "sambalpur");
  assert.equal(rows.find((r) => r.medal === "bronze")?.collegeId, "bodh-gaya");
  assert.ok(rows.every((r) => r.published === false));
});

test("draftToResultRows: returns empty array for null draft", () => {
  const draft: EventResultDraft = {
    eventId: "cricket-men",
    gold: null,
    silver: null,
    bronze: null,
  };
  
  const rows = draftToResultRows(draft, true);
  assert.equal(rows.length, 0);
});

test("groupResultsByEvent: groups results correctly", () => {
  const base = {
    $id: "r1",
    $createdAt: "2026-12-25T00:00:00.000Z",
    $updatedAt: "2026-12-26T00:00:00.000Z",
  };
  
  const results: ResultRow[] = [
    { ...base, $id: "r1", eventId: "badminton-men", collegeId: "ranchi", medal: "gold", published: true },
    { ...base, $id: "r2", eventId: "badminton-men", collegeId: "guwahati", medal: "silver", published: true },
    { ...base, $id: "r3", eventId: "chess", collegeId: "sambalpur", medal: "bronze", published: false },
  ];
  
  const grouped = groupResultsByEvent(results);
  
  assert.equal(grouped.size, 2);
  
  const badminton = grouped.get("badminton-men");
  assert.ok(badminton);
  assert.equal(badminton.gold, "ranchi");
  assert.equal(badminton.silver, "guwahati");
  assert.equal(badminton.bronze, null);
  
  const chess = grouped.get("chess");
  assert.ok(chess);
  assert.equal(chess.gold, null);
  assert.equal(chess.silver, null);
  assert.equal(chess.bronze, "sambalpur");
});
