"use client";

import { useState } from "react";
import { collegeBySlug } from "@/data/colleges";
import { sportShortLabel } from "@/data/sports";
import { fetchColleges, fetchEvents, fetchPublishedResults } from "@/lib/appwrite/data";
import type { CollegeRow, ResultRow } from "@/lib/appwrite/types";
import { updatedParts } from "@/lib/format";
import { computeStandings } from "@/lib/medals";
import { useResource } from "@/lib/useResource";
import { RibbonLoader } from "@/components/Ribbon";
import { CollegeBadge, EmptyState, MedalChip, MedalKey } from "@/components/ui";

const REFRESH_MS = 30_000;

/** Public medal table: reads only published results, no session needed. */
export function MedalTable() {
  const results = useResource(fetchPublishedResults, REFRESH_MS);
  const colleges = useResource(fetchColleges);
  const [showByEvent, setShowByEvent] = useState(false);

  if (results.loading) return <RibbonLoader label="Loading medals" />;
  if (results.error) {
    return (
      <EmptyState title="Medals can't load right now.">
        Check your connection and try again in a moment.
      </EmptyState>
    );
  }

  const rows = results.data ?? [];
  const standings = computeStandings(rows);
  const leader = standings[0]?.rank === 1 ? standings[0] : null;
  const logoOf = (slug: string) => (colleges.data ?? []).find((c: CollegeRow) => c.slug === slug)?.logoFileId;
  const latest = rows
    .map((r) => r.$updatedAt)
    .sort()
    .at(-1);
  const up = latest ? updatedParts(latest) : null;

  return (
    <div>
      <p className="text-text-3 text-caption mb-3.5">
        Ranked by golds, then silvers, then bronzes.
        {up ? (
          <>
            {" "}
            Updated {up.day}
            <sup>{up.suffix}</sup> {up.month}, {up.time}.
          </>
        ) : null}
      </p>

      {leader ? (
        <section
          aria-label="Leading college"
          className="bg-charcoal-2 border-line-dark rounded-2 relative mb-3 overflow-hidden border p-4"
        >
          <div className="flex items-center gap-2">
            <span className="bg-medal-gold text-ink text-caption rounded-1 grid h-[22px] w-[22px] place-items-center font-bold">
              1
            </span>
            <span className="date-lockup text-caption text-paper">Leading</span>
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            <CollegeBadge slug={leader.slug} logoFileId={logoOf(leader.slug)} size={48} />
            <div>
              <p className="font-display text-title uppercase">{leader.name}</p>
              <p className="text-text-3 text-caption">
                {leader.total} {leader.total === 1 ? "medal" : "medals"}
              </p>
            </div>
          </div>
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-1"
            style={{
              background:
                "linear-gradient(90deg, var(--color-ribbon-red) 0 20%, var(--color-ribbon-amber) 20% 40%, var(--color-ribbon-green) 40% 60%, var(--color-ribbon-pink) 60% 80%, var(--color-ribbon-teal) 80%)",
            }}
          />
        </section>
      ) : (
        <div className="mb-3">
          <EmptyState title="No results published yet.">
            Medals appear here as soon as the committee publishes the first result.
          </EmptyState>
        </div>
      )}

      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Medals by college</caption>
        <thead>
          <tr className="border-text-3 border-b">
            <th scope="col" className="w-[32px] py-1.5">
              <span className="sr-only">Rank</span>
            </th>
            <th scope="col" className="text-text-3 text-caption py-1.5 font-normal">
              College
            </th>
            <th scope="col" className="px-[2px] py-1.5 text-center">
              <MedalKey medal="gold" label="G" />
            </th>
            <th scope="col" className="px-[2px] py-1.5 text-center">
              <MedalKey medal="silver" label="S" />
            </th>
            <th scope="col" className="px-[2px] py-1.5 text-center">
              <MedalKey medal="bronze" label="B" />
            </th>
            <th scope="col" className="text-text-3 text-caption py-1.5 pl-2 text-right font-normal">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {standings.map((r) => (
            <tr key={r.slug} className="border-line-dark border-b">
              <td className={`font-display text-title py-3 ${r.rank === 1 ? "text-gold" : "text-text-3"}`}>
                {r.rank ?? "–"}
              </td>
              <th scope="row" className="py-3 text-left font-bold">
                <span className="text-body flex items-center gap-2">
                  <CollegeBadge slug={r.slug} logoFileId={logoOf(r.slug)} size={28} />
                  {r.name}
                </span>
              </th>
              <td className="px-[2px] py-3 text-center">
                <MedalChip medal="gold">{r.gold}</MedalChip>
              </td>
              <td className="px-[2px] py-3 text-center">
                <MedalChip medal="silver">{r.silver}</MedalChip>
              </td>
              <td className="px-[2px] py-3 text-center">
                <MedalChip medal="bronze">{r.bronze}</MedalChip>
              </td>
              <td className="font-display py-3 pl-2 text-right text-[20px]">{r.total}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        type="button"
        aria-expanded={showByEvent}
        onClick={() => setShowByEvent((v) => !v)}
        className="border-text-3 text-body rounded-1 mt-4 flex h-11 w-full items-center justify-center border font-bold"
      >
        {showByEvent ? "Hide results by event" : "See results by event"}
      </button>
      {showByEvent ? <ResultsByEvent rows={rows} /> : null}
    </div>
  );
}

function ResultsByEvent({ rows }: { rows: ResultRow[] }) {
  const events = useResource(fetchEvents);
  if (rows.length === 0) {
    return <p className="text-text-2 text-body mt-3">No event results yet.</p>;
  }
  const byEvent = new Map<string, ResultRow[]>();
  for (const r of rows) byEvent.set(r.eventId, [...(byEvent.get(r.eventId) ?? []), r]);
  const order = ["gold", "silver", "bronze"];
  return (
    <ul className="mt-3 space-y-2">
      {[...byEvent.entries()].map(([eventId, list]) => {
        const ev = events.data?.find((e) => e.$id === eventId);
        const title = ev ? sportShortLabel(ev.sport) + (ev.round ? ` · ${ev.round}` : "") : "Event";
        return (
          <li key={eventId} className="bg-charcoal-2 border-line-dark rounded-2 border p-3">
            <p className="date-lockup text-caption">{title}</p>
            <ul className="text-body mt-2 space-y-1">
              {list
                .sort((a, b) => order.indexOf(a.medal) - order.indexOf(b.medal))
                .map((r) => (
                  <li key={r.$id} className="flex items-center gap-2">
                    <MedalKey medal={r.medal} label={r.medal[0].toUpperCase()} />
                    {collegeBySlug(r.collegeId)?.name ?? r.collegeId}
                  </li>
                ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
