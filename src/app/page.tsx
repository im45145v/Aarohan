import Link from "next/link";
import { FEST } from "@/data/fest";
import { SPORT_EVENTS, SPORTS } from "@/data/sports";
import { FestDates } from "@/components/FestDates";
import { RibbonStreaks } from "@/components/Ribbon";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="relative">
        <p className="text-text-2 text-caption font-bold tracking-[var(--tracking-date)] uppercase">
          Inter-IIM Sports Fest · Hosted by {FEST.host}
        </p>
        <h1 className="sm:text-hero mt-2 text-[4rem] leading-[0.92]">Aarohan 3.0</h1>
        <FestDates className="text-tagline mt-4" />
        <p className="text-tagline mt-2">{FEST.tagline}</p>
        <p className="text-text-2 mt-2">
          {FEST.venue}, {FEST.city}
        </p>
        <RibbonStreaks className="mt-5 w-56" />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/register" className="btn-primary">
            Register
          </Link>
          <Link
            href="/schedule"
            className="border-line-dark hover:bg-charcoal-2 rounded-1 border px-5 py-3 font-bold"
          >
            See the schedule
          </Link>
        </div>
      </section>

      <PhotoPlaceholder label="Khelgaon Sports Complex" className="aspect-[16/7] w-full" />

      <section aria-labelledby="sports-title">
        <h2 id="sports-title" className="text-heading">
          Sport events
        </h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SPORTS.map((sport, i) => {
            const formats = SPORT_EVENTS.filter((e) => e.sport === sport).map((e) => e.format);
            return (
              <li
                key={sport}
                className="border-line-dark bg-charcoal-2 rounded-2 flex items-baseline gap-3 border p-4"
              >
                <span className="display text-title text-text-3">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="display text-title block">{sport}</span>
                  <span className="text-text-2 text-caption">{formats.join(" & ")}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Quick links">
        <QuickLink
          href="/medals"
          title="Medal table"
          body="Live standings by college, once results are published."
        />
        <QuickLink href="/venues" title="Venue finder" body="Find every court and ground at Khelgaon." />
        <QuickLink
          href="/dashboard"
          title="My pass"
          body="Registration status, QR pass and starred matches."
        />
      </section>
    </div>
  );
}

function QuickLink({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="border-line-dark hover:bg-charcoal-3 bg-charcoal-2 rounded-2 block border p-4"
    >
      <span className="display text-title block">{title}</span>
      <span className="text-text-2 mt-1 block">{body}</span>
    </Link>
  );
}
