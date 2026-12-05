import { COLLEGES } from "@/data/colleges";
import type { MedalKind } from "./appwrite/types";

export interface MedalRowInput {
  eventId: string;
  collegeId: string;
  medal: MedalKind;
  published: boolean;
}

export interface MedalStanding {
  slug: string;
  name: string;
  gold: number;
  silver: number;
  bronze: number;
  total: number;
  /** Standard competition ranking: equal G/S/B share a rank (1, 1, 3). Null when the college has no medals. */
  rank: number | null;
}

/** Counts published medals per college and ranks by golds, then silvers, then bronzes. */
export function computeStandings(results: MedalRowInput[]): MedalStanding[] {
  const counts = new Map<string, Record<MedalKind, number>>();
  for (const c of COLLEGES) counts.set(c.slug, { gold: 0, silver: 0, bronze: 0 });
  for (const r of results) {
    if (!r.published) continue;
    const entry = counts.get(r.collegeId);
    if (entry) entry[r.medal] += 1;
  }
  const rows = COLLEGES.map((c) => {
    const m = counts.get(c.slug)!;
    return {
      slug: c.slug,
      name: c.name,
      ...m,
      total: m.gold + m.silver + m.bronze,
      rank: null as number | null,
    };
  });
  rows.sort(
    (a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.name.localeCompare(b.name),
  );
  let prev: MedalStanding | null = null;
  rows.forEach((row, i) => {
    if (row.total === 0) return;
    const tied = prev && prev.gold === row.gold && prev.silver === row.silver && prev.bronze === row.bronze;
    row.rank = tied && prev ? prev.rank : i + 1;
    prev = row;
  });
  return rows;
}
