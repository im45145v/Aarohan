"use client";

import { useState } from "react";
import { FEST, type FestDay } from "@/data/fest";
import { LiveBadge } from "@/components/LiveBadge";

/**
 * Live timeline with one tab per fest day.
 * TODO: load `events` for the day from Appwrite (ordered by start), subscribe
 * to realtime updates, show <LiveBadge /> on status "live", and let signed-in
 * users star matches.
 */
export function DayTabs() {
  const [day, setDay] = useState<FestDay>(FEST.days[0]);
  return (
    <div>
      <div role="tablist" aria-label="Fest day" className="flex gap-2">
        {FEST.days.map((d) => (
          <button
            key={d}
            role="tab"
            id={`tab-${d}`}
            aria-selected={day === d}
            aria-controls={`panel-${d}`}
            onClick={() => setDay(d)}
            className={`rounded-2 border px-4 py-3 font-bold ${
              day === d
                ? "bg-paper text-ink border-paper"
                : "border-line-dark text-text-2 hover:bg-charcoal-2"
            }`}
          >
            <span className="date-lockup">
              {d}
              <sup>th</sup> Dec
            </span>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`panel-${day}`}
        aria-labelledby={`tab-${day}`}
        className="border-line-dark bg-charcoal-2 rounded-3 mt-4 border p-5"
      >
        <p className="font-bold">No fixtures published for {day} December yet.</p>
        <p className="text-text-2 mt-1">
          The committee will post every match here with its time and venue. Matches in progress show{" "}
          <LiveBadge />
        </p>
      </div>
    </div>
  );
}
