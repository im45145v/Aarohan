import { sportShortLabel } from "@/data/sports";
import type { CollegeRow, EventRow, VenueRow } from "@/lib/appwrite/types";
import { timeIST } from "@/lib/format";
import { CollegeBadge, DiamondStar } from "@/components/ui";
import { LiveBadge } from "@/components/LiveBadge";
import { collegeBySlug } from "@/data/colleges";

interface Props {
  event: EventRow;
  venue?: VenueRow;
  colleges: CollegeRow[];
  starred: boolean;
  onToggleStar: () => void;
  compact?: boolean;
  live?: boolean;
}

export function eventTitle(e: EventRow): string {
  return sportShortLabel(e.sport) + (e.round ? ` · ${e.round}` : "");
}

function Team({ slug, colleges, reverse }: { slug: string; colleges: CollegeRow[]; reverse?: boolean }) {
  const c = collegeBySlug(slug);
  const logo = colleges.find((x) => x.slug === slug)?.logoFileId;
  return (
    <div
      className={`text-body flex items-center gap-2 font-bold ${reverse ? "flex-row-reverse text-right" : ""}`}
    >
      <CollegeBadge slug={slug} logoFileId={logo} size={28} />
      {c?.shortName ?? slug}
    </div>
  );
}

/** A head-to-head match (live or completed). Heats and boards without two colleges show the title only. */
export function MatchCard({ event, venue, colleges, starred, onToggleStar, compact, live }: Props) {
  const head = event.homeCollegeId && event.awayCollegeId;
  const hasScore = event.homeScore != null && event.awayScore != null;
  const meta = [event.progress, venue?.name].filter(Boolean).join(" · ");
  return (
    <article className="match glass" style={{ marginBottom: compact ? 0 : undefined }}>
      <div className="flex items-center justify-between gap-2">
        {live ? <LiveBadge /> : null}
        <h3
          className={live ? "text-fg-2 text-caption min-w-0 flex-1 text-right" : "date-lockup text-caption"}
        >
          {eventTitle(event)}
        </h3>
        <DiamondStar
          on={starred}
          label={`${starred ? "Unstar" : "Star"} ${eventTitle(event)}`}
          onToggle={onToggleStar}
        />
      </div>
      {head ? (
        <div className={`mt-2.5 ${compact ? "space-y-2" : "flex items-center justify-between"}`}>
          <Team slug={event.homeCollegeId!} colleges={colleges} />
          <p
            className={`font-display text-title ${compact ? "" : "text-center"}`}
            aria-label={hasScore ? `${event.homeScore} to ${event.awayScore}` : "versus"}
          >
            {hasScore ? (
              <>
                {event.homeScore} <span className="text-fg-3 mx-1.5 text-[22px]">:</span> {event.awayScore}
              </>
            ) : (
              <span className="font-body text-fg-2 text-body font-bold">vs</span>
            )}
          </p>
          <Team slug={event.awayCollegeId!} colleges={colleges} reverse={!compact} />
        </div>
      ) : event.title ? (
        <p className="text-body mt-2 font-bold">{event.title}</p>
      ) : null}
      {meta ? <p className="text-fg-3 text-caption mt-2">{meta}</p> : null}
    </article>
  );
}

/** A scheduled match: time on the left, fixture on the right. */
export function UpNextCard({ event, venue, starred, onToggleStar }: Omit<Props, "colleges" | "compact">) {
  const home = collegeBySlug(event.homeCollegeId);
  const away = collegeBySlug(event.awayCollegeId);
  const fixture = home && away ? `${home.shortName} vs ${away.shortName}` : event.title;
  const meta = [fixture, venue?.name].filter(Boolean).join(" · ");
  return (
    <article className="next-row">
      <p className="font-display text-[22px] leading-none">{timeIST(event.start)}</p>
      <div className="min-w-0 flex-1">
        <h3 className="text-body font-bold">{eventTitle(event)}</h3>
        {meta ? <p className="text-fg-3 text-caption">{meta}</p> : null}
      </div>
      <DiamondStar
        on={starred}
        label={`${starred ? "Unstar" : "Star"} ${eventTitle(event)}`}
        onToggle={onToggleStar}
      />
    </article>
  );
}
