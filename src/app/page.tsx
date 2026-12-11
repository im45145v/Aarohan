import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Medal, Trophy, Users } from "lucide-react";
import { ARENA_GROUPS } from "@/data/arena";
import { COLLEGES } from "@/data/colleges";
import { FEST } from "@/data/fest";
import { SPORT_EVENTS } from "@/data/sports";
import { HomeDays } from "@/components/HomeDays";
import { HomeHero } from "@/components/HomeHero";
import { KickIntro } from "@/components/KickIntro";

const pad = (n: number) => String(n).padStart(2, "0");
const ICON = { size: 20, strokeWidth: 2, "aria-hidden": true } as const;

export default function HomePage() {
  const days = FEST.days.length;
  const iims = COLLEGES.length;
  const events = SPORT_EVENTS.length;
  return (
    <main id="main" className="flex-1">
      <KickIntro />
      {/* Poster (mobile) + pinned stage (desktop). CSS picks which paints. */}
      <HomeHero />

      {/* Mobile and tablet body under the poster. */}
      <div className="mhome">
        <div className="mx-auto max-w-[760px] px-5 pt-4 pb-(--dock)">
          <p className="dv" data-reveal style={{ ["--i" as string]: 0 }}>
            <CalendarDays size={17} strokeWidth={2} aria-hidden="true" />
            <span>25 to 27 Dec 2026</span>
            <em />
            <MapPin size={17} strokeWidth={2} aria-hidden="true" />
            <span>{FEST.venue}</span>
          </p>
          <div className="ctas" data-reveal style={{ ["--i" as string]: 1 }}>
            <Link href="/register" className="btn btn-primary btn-sk">
              Register <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link href="#arena" className="btn btn-ghost btn-sk">
              Explore sports
            </Link>
          </div>
          <dl className="tiles glass" data-reveal style={{ ["--i" as string]: 2 }}>
            {[
              { Icon: CalendarDays, n: days, label: "Days" },
              { Icon: Users, n: iims, label: "IIMs" },
              { Icon: Trophy, n: events, label: "Events" },
              { Icon: Medal, n: 1, label: "Champion" },
            ].map(({ Icon, n, label }) => (
              <div key={label}>
                <Icon {...ICON} />
                <dd>
                  <b>{n}</b>
                </dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
          <div id="arena" className="mt-5 flex items-center justify-between gap-3" data-reveal>
            <h2 className="d it" style={{ fontSize: 26 }}>
              Explore the arena
            </h2>
            <Link href="/register" className="text-link flex items-center gap-1 text-[13px] font-bold">
              View all <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
          <div className="arena-row">
            {ARENA_GROUPS.map((g, i) => (
              <Link
                key={g.key}
                href="/register"
                className={`arena-card ${g.edge}`}
                data-reveal
                style={{ ["--i" as string]: i }}
              >
                {/* PLACEHOLDER PHOTO: replace with real fest photo */}
                <Image src={g.photo.src} alt="" fill sizes="150px" />
                <span className="d">{g.title.replace(" sports", "")}</span>
                <i className="go">
                  <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
                </i>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop: stat strip, the arena, three days. */}
      <dl className="dstats glass">
        <div data-reveal style={{ ["--i" as string]: 0 }}>
          <dd>
            <b>{pad(days)}</b>
          </dd>
          <dt>
            <small>Days of competition</small>
          </dt>
        </div>
        <div data-reveal style={{ ["--i" as string]: 1 }}>
          <dd>
            <b>{pad(iims)}</b>
          </dd>
          <dt>
            <small>IIMs competing</small>
          </dt>
        </div>
        <div data-reveal style={{ ["--i" as string]: 2 }}>
          <dd>
            <b>{events}</b>
          </dd>
          <dt>
            <small>Events, men&apos;s and women&apos;s</small>
          </dt>
        </div>
        <div data-reveal style={{ ["--i" as string]: 3 }}>
          <dd>
            <b className="hl">01</b>
          </dd>
          <dt>
            <small>Overall champion</small>
          </dt>
        </div>
      </dl>
      <section id="arena-d" className="dsection" aria-labelledby="the-arena">
        <div className="sh" data-reveal>
          <h2 id="the-arena" className="d">
            The arena
          </h2>
          <p>Fifteen events across track, court, field and board.</p>
          <Link href="/register">
            All {events} events <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <div className="cats">
          {ARENA_GROUPS.map((g, i) => (
            <Link
              key={g.key}
              href="/register"
              className={`cat ${g.edge}`}
              data-reveal
              style={{ ["--i" as string]: i }}
            >
              {/* PLACEHOLDER PHOTO: replace with real fest photo */}
              <Image src={g.photo.src} alt="" fill sizes="(min-width: 1024px) 22vw, 0px" />
              <span className="edge" />
              <span className="go">
                <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="tx">
                <span className="d block">{g.title}</span>
                <span className="chips">
                  {g.key === "athletics" ? <span>Men + Women</span> : null}
                  {g.sports
                    .filter((s) => s !== "Athletics")
                    .map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <HomeDays />
    </main>
  );
}
