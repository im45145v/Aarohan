import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Medal, Trophy, Users } from "lucide-react";
import { ARENA_GROUPS } from "@/data/arena";
import { COLLEGES } from "@/data/colleges";
import { FEST } from "@/data/fest";
import { PHOTO_HERO_COLLAGE, PHOTO_HERO_FOOTBALL } from "@/data/placeholders";
import { SPORT_EVENTS } from "@/data/sports";
import { HomeDays } from "@/components/HomeDays";

const pad = (n: number) => String(n).padStart(2, "0");
const ICON = { size: 20, strokeWidth: 2, "aria-hidden": true } as const;

export default function HomePage() {
  const days = FEST.days.length;
  const iims = COLLEGES.length;
  const events = SPORT_EVENTS.length;
  return (
    <main id="main" className="flex-1">
      {/* Mobile and tablet: dark poster hero, then the page in the current theme. */}
      <div className="mhome">
        <section className="poster" aria-label="Aarohan 3.0">
          <div className="sl s1" />
          <div className="sl s2" />
          <div className="sl s3" />
          {/* PLACEHOLDER PHOTO: replace with real fest photo */}
          <Image
            src={PHOTO_HERO_COLLAGE.src}
            alt={PHOTO_HERO_COLLAGE.alt}
            width={PHOTO_HERO_COLLAGE.width}
            height={PHOTO_HERO_COLLAGE.height}
            sizes="340px"
            priority
            className="collage"
          />
          <div className="pscr" />
          <div className="pc">
            <p className="lbl" style={{ color: "var(--on-photo-muted)", fontSize: 10 }}>
              {FEST.host} presents
            </p>
            <h1 className="d hl" style={{ marginTop: 12 }}>
              <span className="it">
                Three days.
                <br />
                One arena.
              </span>
              <br />
              <span className="it gl">Endless glory.</span>
            </h1>
          </div>
        </section>
        <div className="mx-auto max-w-[760px] px-5 pt-4 pb-(--dock)">
          <p className="dv">
            <CalendarDays size={17} strokeWidth={2} aria-hidden="true" />
            <span>25 to 27 Dec 2026</span>
            <em />
            <MapPin size={17} strokeWidth={2} aria-hidden="true" />
            <span>{FEST.venue}</span>
          </p>
          <div className="ctas">
            <Link href="/register" className="btn btn-primary btn-sk">
              Register <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link href="#arena" className="btn btn-ghost btn-sk">
              Explore sports
            </Link>
          </div>
          <dl className="tiles glass">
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
          <div id="arena" className="mt-5 flex items-center justify-between gap-3">
            <h2 className="d it" style={{ fontSize: 26 }}>
              Explore the arena
            </h2>
            <Link href="/register" className="text-link flex items-center gap-1 text-[13px] font-bold">
              View all <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
          <div className="arena-row">
            {ARENA_GROUPS.map((g) => (
              <Link key={g.key} href="/register" className={`arena-card ${g.edge}`}>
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

      {/* Desktop: full-bleed hero, stat strip, the arena, three days. */}
      <section className="dhero" aria-label="Aarohan 3.0">
        <div className="ph">
          {/* PLACEHOLDER PHOTO: replace with real fest photo */}
          <Image
            src={PHOTO_HERO_FOOTBALL.src}
            alt={PHOTO_HERO_FOOTBALL.alt}
            fill
            sizes="(min-width: 1024px) 56vw, 0px"
          />
        </div>
        <div className="scrim" />
        <div className="sl" style={{ left: "53.5%", width: 22, background: "var(--color-blue)" }} />
        <div className="sl" style={{ left: "55.8%", width: 8, background: "var(--color-gold)" }} />
        <div className="copy">
          <p className="lbl" style={{ color: "var(--on-photo-muted)" }}>
            {FEST.host} presents · Inter-IIM sports fest
          </p>
          <h1 className="d hl">
            Three days.
            <br />
            One arena.
            <br />
            <em>Endless glory.</em>
          </h1>
          <p className="meta">
            <span>
              <CalendarDays size={18} strokeWidth={2} aria-hidden="true" />
              25 to 27 December 2026
            </span>
            <span>
              <MapPin size={18} strokeWidth={2} aria-hidden="true" />
              {FEST.venue}, {FEST.city}
            </span>
          </p>
          <div className="cta">
            <Link href="/register" className="btn btn-primary">
              Register <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link href="#arena-d" className="btn btn-ghost" style={{ color: "var(--color-paper)" }}>
              Explore sports
            </Link>
          </div>
        </div>
      </section>
      <dl className="dstats glass">
        <div>
          <dd>
            <b>{pad(days)}</b>
          </dd>
          <dt>
            <small>Days of competition</small>
          </dt>
        </div>
        <div>
          <dd>
            <b>{pad(iims)}</b>
          </dd>
          <dt>
            <small>IIMs competing</small>
          </dt>
        </div>
        <div>
          <dd>
            <b>{events}</b>
          </dd>
          <dt>
            <small>Events, men&apos;s and women&apos;s</small>
          </dt>
        </div>
        <div>
          <dd>
            <b className="hl">01</b>
          </dd>
          <dt>
            <small>Overall champion</small>
          </dt>
        </div>
      </dl>
      <section id="arena-d" className="dsection" aria-labelledby="the-arena">
        <div className="sh">
          <h2 id="the-arena" className="d">
            The arena
          </h2>
          <p>Fifteen events across track, court, field and board.</p>
          <Link href="/register">
            All {events} events <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <div className="cats">
          {ARENA_GROUPS.map((g) => (
            <Link key={g.key} href="/register" className={`cat ${g.edge}`}>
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
