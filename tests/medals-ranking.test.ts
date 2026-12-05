import assert from "node:assert/strict";
import { test } from "node:test";
import { computeStandings } from "@/lib/medals";

const m = (collegeId: string, medal: "gold" | "silver" | "bronze", published = true) => ({
  eventId: `e-${Math.random()}`,
  collegeId,
  medal,
  published,
});

test("ranking: golds count more than silvers", () => {
  const s = computeStandings([
    m("ranchi", "silver"),
    m("ranchi", "silver"),
    m("ranchi", "silver"),
    m("guwahati", "gold"),
  ]);
  
  assert.equal(s[0].slug, "guwahati");
  assert.equal(s[0].rank, 1);
  assert.equal(s[1].slug, "ranchi");
  assert.equal(s[1].rank, 2);
});

test("ranking: silvers count more than bronzes", () => {
  const s = computeStandings([
    m("raipur", "bronze"),
    m("raipur", "bronze"),
    m("raipur", "bronze"),
    m("sambalpur", "silver"),
  ]);
  
  assert.equal(s[0].slug, "sambalpur");
  assert.equal(s[0].rank, 1);
  assert.equal(s[1].slug, "raipur");
  assert.equal(s[1].rank, 2);
});

test("ranking: more golds beats fewer golds with more silvers", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("ranchi", "gold"),
    m("guwahati", "gold"),
    m("guwahati", "silver"),
    m("guwahati", "silver"),
    m("guwahati", "silver"),
  ]);
  
  assert.equal(s[0].slug, "ranchi");
  assert.equal(s[1].slug, "guwahati");
});

test("tie: exact same medals share rank, next rank skips", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("ranchi", "silver"),
    m("guwahati", "gold"),
    m("guwahati", "silver"),
    m("raipur", "bronze"),
  ]);
  
  const ranchi = s.find((r) => r.slug === "ranchi");
  const guwahati = s.find((r) => r.slug === "guwahati");
  const raipur = s.find((r) => r.slug === "raipur");
  
  assert.equal(ranchi?.rank, 1);
  assert.equal(guwahati?.rank, 1);
  assert.equal(raipur?.rank, 3);
});

test("tie: three-way tie shares rank", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("guwahati", "gold"),
    m("raipur", "gold"),
    m("sambalpur", "silver"),
  ]);
  
  const tied = s.filter((r) => r.gold === 1);
  assert.equal(tied.length, 3);
  assert.ok(tied.every((r) => r.rank === 1));
  
  const fourth = s.find((r) => r.slug === "sambalpur");
  assert.equal(fourth?.rank, 4);
});

test("tie: different totals but same G/S/B breakdown tie", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("ranchi", "gold"),
    m("ranchi", "silver"),
    m("guwahati", "gold"),
    m("guwahati", "gold"),
    m("guwahati", "silver"),
  ]);
  
  const ranchi = s.find((r) => r.slug === "ranchi");
  const guwahati = s.find((r) => r.slug === "guwahati");
  
  assert.equal(ranchi?.rank, 1);
  assert.equal(guwahati?.rank, 1);
});

test("tie: break by name alphabetically", () => {
  const s = computeStandings([
    m("sambalpur", "gold"),
    m("bodh-gaya", "gold"),
  ]);
  
  assert.equal(s[0].slug, "bodh-gaya");
  assert.equal(s[1].slug, "sambalpur");
  assert.equal(s[0].rank, 1);
  assert.equal(s[1].rank, 1);
});

test("tie: colleges with zero medals have null rank", () => {
  const s = computeStandings([m("ranchi", "gold")]);
  
  const withMedals = s.filter((r) => r.total > 0);
  const withoutMedals = s.filter((r) => r.total === 0);
  
  assert.equal(withMedals.length, 1);
  assert.equal(withMedals[0].rank, 1);
  
  assert.equal(withoutMedals.length, 4);
  assert.ok(withoutMedals.every((r) => r.rank === null));
});

test("complex ranking scenario", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("ranchi", "gold"),
    m("ranchi", "gold"),
    m("ranchi", "silver"),
    m("ranchi", "silver"),
    m("ranchi", "bronze"),
    
    m("guwahati", "gold"),
    m("guwahati", "gold"),
    m("guwahati", "gold"),
    m("guwahati", "silver"),
    m("guwahati", "silver"),
    m("guwahati", "bronze"),
    
    m("raipur", "gold"),
    m("raipur", "gold"),
    m("raipur", "silver"),
    m("raipur", "silver"),
    m("raipur", "silver"),
    
    m("sambalpur", "silver"),
    m("sambalpur", "bronze"),
    
    m("bodh-gaya", "bronze"),
  ]);
  
  const ranchi = s.find((r) => r.slug === "ranchi");
  const guwahati = s.find((r) => r.slug === "guwahati");
  const raipur = s.find((r) => r.slug === "raipur");
  const sambalpur = s.find((r) => r.slug === "sambalpur");
  const bodhGaya = s.find((r) => r.slug === "bodh-gaya");
  
  assert.equal(ranchi?.rank, 1);
  assert.equal(guwahati?.rank, 1);
  assert.equal(raipur?.rank, 3);
  assert.equal(sambalpur?.rank, 4);
  assert.equal(bodhGaya?.rank, 5);
});

test("ranking: all five colleges with medals", () => {
  const s = computeStandings([
    m("ranchi", "gold"),
    m("ranchi", "gold"),
    m("guwahati", "gold"),
    m("guwahati", "silver"),
    m("raipur", "silver"),
    m("raipur", "bronze"),
    m("sambalpur", "bronze"),
    m("sambalpur", "bronze"),
    m("bodh-gaya", "bronze"),
  ]);
  
  assert.equal(s[0].slug, "ranchi");
  assert.equal(s[1].slug, "guwahati");
  assert.equal(s[2].slug, "raipur");
  assert.equal(s[3].slug, "sambalpur");
  assert.equal(s[4].slug, "bodh-gaya");
  
  assert.equal(s[0].rank, 1);
  assert.equal(s[1].rank, 2);
  assert.equal(s[2].rank, 3);
  assert.equal(s[3].rank, 4);
  assert.equal(s[4].rank, 5);
});
