"use client";

import Image from "next/image";
import { useState } from "react";
import { publicConfig } from "@/config/env";
import { collegeBySlug } from "@/data/colleges";
import { PHOTO_TEAM } from "@/data/placeholders";
import { sportShortLabel } from "@/data/sports";
import { fetchColleges, fetchEvents, fetchPublishedResults } from "@/lib/appwrite/data";
import type { CollegeRow, ResultRow } from "@/lib/appwrite/types";
import { updatedParts } from "@/lib/format";
import { computeStandings } from "@/lib/medals";
import { useNavState } from "@/lib/VisibilityProvider";
import { useResource } from "@/lib/useResource";
import { SlashLoader } from "@/components/SlashLoader";
import { CollegeBadge, EmptyState, MedalChip, MedalKey } from "@/components/ui";

const REFRESH_MS = 30_000;

/** Public medal table: reads only published results, no session needed. */
export function MedalTable() {
  const results = useResource(fetchPublishedResults, REFRESH_MS);
  const colleges = useResource(fetchColleges);
  const [showByEvent, setShowByEvent] = useState(false);
  // Results by event name the events, so they need the Schedule page to be visible.
  const canSchedule = useNavState().canSee("/schedule");

  if (results.loading) {
    return (
      <>
        <MedalHero hasResults={false} />
        <div className="pt-6">
          <SlashLoader label="Loading medals" />
        </div>
      </>
    );
  }
  if (results.error) {
    return (
      <>
        <MedalHero hasResults={false} />
        <div className="pt-6">
          <EmptyState title="Medals can't load right now.">
            Check your connection and try again in a moment.
          </EmptyState>
        </div>
      </>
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
  const hasResults = rows.length > 0;

  return (
    <div>
      <MedalHero hasResults={hasResults}>
        {leader ? (
          <section aria-label="Leading college" className="leader glass">
            <p className="lbl text-fg-2" style={{ fontSize: 10 }}>
              Leading
            </p>
            <div className="mt-2.5 flex items-center gap-3">
              <CollegeBadge slug={leader.slug} logoFileId={logoOf(leader.slug)} size={46} />
              <div className="min-w-0">
                <p className="d" style={{ fontSize: 30, lineHeight: 1.05 }}>
                  {leader.name}
                </p>
                <p className="text-fg-2 text-caption">
                  {leader.total} {leader.total === 1 ? "medal" : "medals"}
                </p>
              </div>
              <div className="ml-auto flex gap-1.5">
                <MedalChip medal="gold">{leader.gold}</MedalChip>
                <MedalChip medal="silver">{leader.silver}</MedalChip>
                <MedalChip medal="bronze">{leader.bronze}</MedalChip>
              </div>
            </div>
          </section>
        ) : null}
      </MedalHero>

      {leader ? null : (
        <div className="mt-5 mb-3">
          <EmptyState title="No results published yet.">
            Medals appear here as soon as the committee publishes the first result.
          </EmptyState>
        </div>
      )}

      <table className="mt-3.5 w-full border-collapse text-left">
        <caption className="sr-only">Medals by college</caption>
        <thead>
          <tr className="border-line border-b">
            <th scope="col" className="w-[32px] py-1.5">
              <span className="sr-only">Rank</span>
            </th>
            <th scope="col" className="text-fg-3 text-caption py-1.5 font-normal">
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
            <th scope="col" className="text-fg-3 text-caption py-1.5 pl-2 text-right font-normal">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {standings.map((r) => (
            <tr key={r.slug} className="border-line border-b">
              <td className={`font-display text-title text-fg-3 py-3`}>{r.rank ?? "–"}</td>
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

      <p className="text-fg-2 text-caption mt-3">
        Ranked by golds, then silvers, then bronzes.
        {up ? (
          <>
            {" "}
            Updated {up.day} {up.month}, {up.time}.
          </>
        ) : null}
      </p>

      {canSchedule ? (
        <>
          <button
            type="button"
            aria-expanded={showByEvent}
            onClick={() => setShowByEvent((v) => !v)}
            className="btn btn-ghost mt-4 w-full items-center justify-center border font-bold"
          >
            {showByEvent ? "Hide results by event" : "See results by event"}
          </button>
          {showByEvent ? <ResultsByEvent rows={rows} /> : null}
        </>
      ) : null}
    </div>
  );
}

/** Photo header with the page title. Photo is a placeholder; the Sample tag shows while fixtures stand in for results or when no published results exist. */
function MedalHero({ children, hasResults }: { children?: React.ReactNode; hasResults: boolean }) {
  const showSampleTag = publicConfig.dev.fixtures || !hasResults;
  
  return (
    <header className="medal-hero on-photo" style={children ? undefined : { height: 190 }}>
      {/* PLACEHOLDER PHOTO: replace with real fest photo */}
      <Image src={PHOTO_TEAM.src} alt="" fill sizes="(min-width: 1024px) 980px, 100vw" />
      <div className="scr" />
      <div className="mh-title relative z-[2] flex items-start justify-between">
        <h1 className="d it" style={{ fontSize: 40, lineHeight: 1 }}>
          Medal table
        </h1>
        {showSampleTag ? (
          <span
            className="tag"
            style={{ color: "var(--on-photo-muted)", borderColor: "rgba(242,240,232,.3)" }}
          >
            Sample
          </span>
        ) : null}
      </div>
      {children}
    </header>
  );
}

function ResultsByEvent({ rows }: { rows: ResultRow[] }) {
  const events = useResource(fetchEvents);
  if (rows.length === 0) {
    return <p className="text-fg-2 text-body mt-3">No event results yet.</p>;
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
          <li key={eventId} className="bg-bg-2 border-line rounded-2 border p-3">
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
