import Link from "next/link";
import { publicConfig } from "@/config/env";
import { COLLEGES } from "@/data/colleges";
import { FEST } from "@/data/fest";
import { SPORT_EVENTS } from "@/data/sports";
import { formatInr } from "@/lib/format";
import { FestDates } from "@/components/FestDates";
import { RibbonBar } from "@/components/Ribbon";

export default function HomePage() {
  const stats = [
    { value: String(SPORT_EVENTS.length), label: "Events" },
    { value: String(COLLEGES.length), label: "IIMs" },
    { value: String(FEST.days.length), label: "Days" },
    { value: formatInr(publicConfig.feeInr), label: "Per person" },
  ];
  return (
    <div className="pt-3">
      <RibbonBar className="-skew-y-3" />
      <FestDates className="mt-8" />
      <h1 className="text-heading mt-2.5 mb-2">
        Three days.
        <br />
        One arena.
      </h1>
      <p className="text-tagline text-text-2">
        Five IIMs. {SPORT_EVENTS.length} events. {FEST.venue}, {FEST.city}.
      </p>
      <Link href="/register" className="btn-primary mt-5 flex h-[50px] items-center justify-center">
        Register for your sports
      </Link>
      <div className="mt-5 flex items-start justify-between">
        {stats.map((s) => (
          <div key={s.label}>
            <p className="font-display text-title uppercase">{s.value}</p>
            <p className="text-text-3 text-caption">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
