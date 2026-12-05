"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { VENUE_CATEGORIES, categorySingular } from "@/data/venues";
import { fetchEvents, fetchVenues } from "@/lib/appwrite/data";
import type { EventRow, VenueRow } from "@/lib/appwrite/types";
import { useNavState } from "@/lib/VisibilityProvider";
import { useResource } from "@/lib/useResource";
import { RibbonLoader } from "@/components/Ribbon";
import { Chip, EmptyState, Kicker } from "@/components/ui";

const OUTLINE = "border-2 border-line-dark";

/**
 * Khelgaon venue finder. The map is a schematic: pins sit at each venue's
 * mapX / mapY (percent of the map). Selecting a pin updates the URL to
 * /venues/<slug> so any venue can be linked to directly.
 */
export function VenueFinder({ initialSlug }: { initialSlug?: string }) {
  const venues = useResource(fetchVenues);
  // Live status and "Matches here" come from the schedule, so they need that page to be visible.
  const nav = useNavState();
  const canSchedule = nav.canSee("/schedule");
  const events = useResource(
    useCallback(() => (canSchedule ? fetchEvents() : Promise.resolve([] as EventRow[])), [canSchedule]),
    30_000,
  );
  const [category, setCategory] = useState<string>("all");
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(initialSlug);

  if (venues.loading) return <RibbonLoader label="Loading venues" />;
  if (venues.error) {
    return (
      <EmptyState title="Venues can't load right now.">
        Check your connection and try again in a moment.
      </EmptyState>
    );
  }

  const all = venues.data ?? [];
  const shown = all.filter((v) => category === "all" || v.category === category);
  const selected = all.find((v) => v.slug === selectedSlug);
  const liveNow = (v: VenueRow) =>
    (events.data ?? []).some((e) => e.status === "live" && (e.venueId === v.slug || e.venueId === v.$id));

  const select = (slug: string | undefined) => {
    setSelectedSlug(slug);
    window.history.replaceState(null, "", slug ? `/venues/${slug}` : "/venues");
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Venue category">
        <Chip selected={category === "all"} onClick={() => setCategory("all")}>
          All
        </Chip>
        {VENUE_CATEGORIES.map((c) => (
          <Chip key={c.id} selected={category === c.id} onClick={() => setCategory(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      <div className="bg-charcoal-2 border-line-dark rounded-2 relative aspect-[7/6] w-full overflow-hidden border md:aspect-[16/10]">
        {/* Schematic layout: courts, main ground, indoor halls and the open area. */}
        <div aria-hidden className={`${OUTLINE} absolute top-[9%] left-[7%] h-[29%] w-[43%] rounded-[4px]`} />
        <div
          aria-hidden
          className={`${OUTLINE} absolute top-[9%] left-[56%] h-[55%] w-[37%] rounded-[60px]`}
        />
        <div
          aria-hidden
          className={`${OUTLINE} absolute top-[45%] left-[7%] h-[18%] w-[20%] rounded-[4px]`}
        />
        <div
          aria-hidden
          className={`${OUTLINE} absolute top-[45%] left-[30%] h-[18%] w-[20%] rounded-[4px]`}
        />
        <div
          aria-hidden
          className="border-line-dark absolute top-[73%] left-[7%] h-[18%] w-[86%] rounded-[4px] border-2 border-dashed"
        />
        <p className="text-text-3 text-caption absolute right-2.5 bottom-2">Schematic map</p>
        {all
          .filter((v) => v.mapX != null && v.mapY != null && (category === "all" || v.category === category))
          .map((v) => {
            const on = v.slug === selectedSlug;
            return (
              <button
                key={v.$id}
                type="button"
                aria-label={v.name}
                aria-pressed={on}
                onClick={() => select(v.slug)}
                className="absolute -translate-x-1/2 -translate-y-1/2 p-3"
                style={{ left: `${v.mapX}%`, top: `${v.mapY}%` }}
              >
                {on ? (
                  <span className="bg-blue border-paper block h-[26px] w-[26px] -rotate-45 rounded-[50%_50%_50%_0] border-2" />
                ) : (
                  <span className="bg-charcoal border-paper block h-[18px] w-[18px] rounded-full border-2" />
                )}
              </button>
            );
          })}
      </div>

      {all.length === 0 ? (
        <div className="mt-3.5">
          <EmptyState title="No venues listed yet.">
            Courts, grounds, food and help points show up here once the committee confirms the layout.
          </EmptyState>
        </div>
      ) : selected ? (
        <section
          aria-label={selected.name}
          className="bg-charcoal-2 border-line-dark rounded-2 mt-3.5 border p-3.5"
        >
          <Kicker className="text-text-2">{categorySingular(selected.category)}</Kicker>
          <h2 className="mt-1.5 mb-1">{selected.name}</h2>
          <p className="text-text-3 text-caption">
            {[selected.sport, liveNow(selected) ? "Live now" : null].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-3 flex gap-2.5">
            {selected.mapsUrl ? (
              <a
                href={selected.mapsUrl}
                className="btn-primary flex h-[42px] flex-1 items-center justify-center"
                rel="noopener noreferrer"
              >
                Directions
              </a>
            ) : null}
            {canSchedule ? (
              <Link
                href={`/schedule?venue=${selected.slug}`}
                prefetch={false}
                className="border-text-3 text-body rounded-1 flex h-[42px] flex-1 items-center justify-center border font-bold"
              >
                Matches here
              </Link>
            ) : null}
          </div>
        </section>
      ) : (
        <p className="text-text-2 text-body mt-3.5">Tap a pin or pick a venue below.</p>
      )}

      {shown.length > 0 ? (
        <ul className="mt-3.5 space-y-2" aria-label="All venues">
          {shown.map((v) => (
            <li key={v.$id}>
              <button
                type="button"
                onClick={() => select(v.slug)}
                aria-current={v.slug === selectedSlug}
                className={`bg-charcoal-2 rounded-2 flex w-full items-center justify-between border px-3.5 py-3 text-left ${
                  v.slug === selectedSlug ? "border-paper" : "border-line-dark"
                }`}
              >
                <span>
                  <span className="text-body block font-bold">{v.name}</span>
                  <span className="text-text-3 text-caption">
                    {categorySingular(v.category)}
                    {v.sport ? ` · ${v.sport}` : ""}
                  </span>
                </span>
                {liveNow(v) ? <span className="text-caption font-bold">Live now</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
