"use client";

import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { LayoutGrid, LayoutList } from "lucide-react";
import { FEST, type FestDay } from "@/data/fest";
import { fetchColleges, fetchEvents, fetchVenues } from "@/lib/appwrite/data";
import type { EventRow } from "@/lib/appwrite/types";
import { festDayToday } from "@/lib/format";
import { useResource } from "@/lib/useResource";
import { useStarred } from "@/lib/useStarred";
import { LiveBadge } from "@/components/LiveBadge";
import { RibbonLoader } from "@/components/Ribbon";
import { Chip, EmptyState, Kicker } from "@/components/ui";
import { MatchCard, UpNextCard } from "./MatchCard";

type Filter = "all" | "starred" | "courts";
type View = "list" | "grid";

const REFRESH_MS = 30_000;
const noopSubscribe = () => () => {};

/** Live timeline: day tabs, Live now, Up next, Completed (collapsed). Public, no session needed. */
export function Timeline() {
  const events = useResource(fetchEvents, REFRESH_MS);
  const venues = useResource(fetchVenues);
  const colleges = useResource(fetchColleges);
  const starred = useStarred();
  const query = useSearchParams();
  const venueParam = query.get("venue");
  // Optional deep links: /schedule?day=26&view=grid&completed=1
  const dayParam = Number(query.get("day"));

  // Default to today's tab during the fest. The server snapshot is null so hydration matches.
  const today = useSyncExternalStore(
    noopSubscribe,
    () => festDayToday(),
    () => null,
  );
  const [picked, setPicked] = useState<FestDay | null>(
    (FEST.days as readonly number[]).includes(dayParam) ? (dayParam as FestDay) : null,
  );
  const day = picked ?? (today as FestDay | null) ?? FEST.days[0];
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<View>(query.get("view") === "grid" ? "grid" : "list");
  const [showCompleted, setShowCompleted] = useState(query.get("completed") === "1");

  if (events.loading) return <RibbonLoader label="Loading schedule" />;
  if (events.error) {
    return (
      <EmptyState title="The schedule can't load right now.">
        Check your connection and try again in a moment.
      </EmptyState>
    );
  }

  const venueList = venues.data ?? [];
  const venueOf = (e: EventRow) => venueList.find((v) => v.slug === e.venueId || v.$id === e.venueId);

  const dayEvents = (events.data ?? [])
    .filter((e) => e.day === day && e.status !== "cancelled")
    .filter((e) => (venueParam ? venueOf(e)?.slug === venueParam : true))
    .filter((e) => (filter === "starred" ? starred.has(e.$id) : true))
    .filter((e) => (filter === "courts" ? venueOf(e)?.category === "court" : true))
    .sort((a, b) => a.start.localeCompare(b.start));

  const live = dayEvents.filter((e) => e.status === "live");
  const next = dayEvents.filter((e) => e.status === "scheduled");
  const done = dayEvents.filter((e) => e.status === "completed");
  const cl = colleges.data ?? [];

  const matchCard = (e: EventRow) => (
    <MatchCard
      key={e.$id}
      event={e}
      venue={venueOf(e)}
      colleges={cl}
      starred={starred.has(e.$id)}
      onToggleStar={() => starred.toggle(e.$id)}
      compact={view === "grid"}
    />
  );
  const listClass = view === "grid" ? "grid grid-cols-2 gap-2.5" : "space-y-2.5";

  return (
    <div>
      <div
        role="tablist"
        aria-label="Fest day"
        className="border-text-3 rounded-1 flex overflow-hidden border"
      >
        {FEST.days.map((d) => (
          <button
            key={d}
            role="tab"
            aria-selected={day === d}
            onClick={() => setPicked(d)}
            className={`text-caption flex-1 py-2.5 text-center font-bold ${day === d ? "bg-paper text-ink" : "text-text-2"}`}
          >
            {d}
            <sup>th</sup> Dec
          </button>
        ))}
      </div>

      <div className="my-3.5 flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
            All
          </Chip>
          <Chip selected={filter === "starred"} onClick={() => setFilter("starred")}>
            Starred
          </Chip>
          <Chip selected={filter === "courts"} onClick={() => setFilter("courts")}>
            Courts
          </Chip>
        </div>
        <div className="text-text-2 text-caption flex items-center gap-1" role="group" aria-label="Layout">
          <ViewButton active={view === "list"} label="List" onClick={() => setView("list")}>
            <LayoutList size={16} aria-hidden />
          </ViewButton>
          <ViewButton active={view === "grid"} label="Grid" onClick={() => setView("grid")}>
            <LayoutGrid size={16} aria-hidden />
          </ViewButton>
        </div>
      </div>

      {venueParam ? (
        <p className="text-text-2 text-caption mb-3">
          Showing matches at{" "}
          <strong className="text-paper">
            {venueList.find((v) => v.slug === venueParam)?.name ?? venueParam}
          </strong>
          .{" "}
          <a href="/schedule" className="underline">
            Clear
          </a>
        </p>
      ) : null}

      {dayEvents.length === 0 ? (
        <EmptyState title={emptyTitle(filter, day)}>
          {filter === "all"
            ? "The committee posts every match here with its time and venue as soon as it is scheduled."
            : "Try the All filter."}
        </EmptyState>
      ) : (
        <>
          {live.length > 0 ? (
            <section aria-label="Live now" className="mb-5">
              <div className="mb-2.5 flex items-center gap-2.5">
                <LiveBadge label="Live now" />
                <span className="text-text-3 text-caption">
                  {live.length} {live.length === 1 ? "match" : "matches"}
                </span>
              </div>
              <div className={listClass}>{live.map(matchCard)}</div>
            </section>
          ) : null}

          {next.length > 0 ? (
            <section aria-label="Up next" className="mb-3">
              <Kicker className="text-text-2 mb-2.5">Up next</Kicker>
              <div className="space-y-2.5">
                {next.map((e) => (
                  <UpNextCard
                    key={e.$id}
                    event={e}
                    venue={venueOf(e)}
                    starred={starred.has(e.$id)}
                    onToggleStar={() => starred.toggle(e.$id)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {done.length > 0 ? (
            <section aria-label="Completed">
              <button
                type="button"
                aria-expanded={showCompleted}
                onClick={() => setShowCompleted((v) => !v)}
                className="bg-charcoal-2 border-line-dark rounded-2 mb-2.5 flex w-full items-center justify-between border px-3.5 py-3"
              >
                <span className="text-body font-bold">Completed · {done.length}</span>
                <span className="text-text-3 text-caption">{showCompleted ? "Hide ▴" : "Show ▾"}</span>
              </button>
              {showCompleted ? <div className={listClass}>{done.map(matchCard)}</div> : null}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function emptyTitle(filter: Filter, day: number) {
  if (filter === "starred") return "No starred matches on this day.";
  if (filter === "courts") return `No court matches on ${day} December.`;
  return `No fixtures published for ${day} December yet.`;
}

function ViewButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-1 flex h-9 items-center gap-1 px-2 font-bold ${active ? "text-paper" : "text-text-3"}`}
    >
      {children}
      {label}
    </button>
  );
}
