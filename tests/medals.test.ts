import assert from "node:assert/strict";
import { test } from "node:test";
import { computeStandings } from "@/lib/medals";

const m = (collegeId: string, medal: "gold" | "silver" | "bronze", published = true) => ({
  eventId: `e-${Math.random()}`,
  collegeId,
  medal,
  published,
});

test("no results: five colleges, all unranked", () => {
  const s = computeStandings([]);
  assert.equal(s.length, 5);
  assert.ok(s.every((r) => r.rank === null && r.total === 0));
});

test("unpublished results never count", () => {
  const s = computeStandings([m("ranchi", "gold", false)]);
  assert.ok(s.every((r) => r.total === 0));
});

test("ranks golds, then silvers, then bronzes", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("ranchi", "bronze"),
    m("guwahati", "gold"),
    m("guwahati", "silver"),
    m("raipur", "silver"),
    m("raipur", "silver"),
  ]);
  assert.deepEqual(
    s.slice(0, 3).map((r) => r.slug),
    ["guwahati", "ranchi", "raipur"],
  );
  assert.deepEqual(
    s.slice(0, 3).map((r) => r.rank),
    [1, 2, 3],
  );
});

test("exact ties share a rank", () => {
  const s = computeStandings([m("ranchi", "gold"), m("guwahati", "gold"), m("raipur", "silver")]);
  assert.deepEqual(
    s.slice(0, 3).map((r) => r.rank),
    [1, 1, 3],
  );
});
