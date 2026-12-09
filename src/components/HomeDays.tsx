"use client";

import { useNavState } from "@/lib/VisibilityProvider";
import { SAMPLE_DAYS } from "@/data/sample";
import { SlashMark } from "./Wordmark";

/**
 * Desktop Home: the "Three days" preview. It is a window onto the Schedule
 * page, so it follows that page's visibility: viewers who can't see Schedule
 * don't get the section at all. The fixtures are samples and say so.
 */
export function HomeDays() {
  const nav = useNavState();
  if (!nav.canSee("/schedule")) return null;
  return (
    <section className="dsection" aria-labelledby="three-days">
      <div className="sh" data-reveal>
        <h2 id="three-days" className="d">
          Three days
        </h2>
        <p>Full schedule opens closer to the fest.</p>
        <span className="tag" style={{ marginLeft: "auto" }}>
          Sample fixtures
        </span>
      </div>
      <div className="days3">
        {SAMPLE_DAYS.map((d, i) => (
          <div key={d.day} className="day" data-reveal style={{ ["--i" as string]: i }}>
            <div className="top">
              <div>
                <p className="lbl text-fg-3">
                  Day {i + 1} · {d.weekday}
                </p>
                <p className="n mt-2.5">{d.day} Dec</p>
              </div>
              {i === 0 ? <SlashMark /> : null}
            </div>
            <ul>
              {d.items.map((it) => (
                <li key={it.time}>
                  <span>{it.time}</span>
                  {it.title}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
