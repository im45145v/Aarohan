import Image from "next/image";
import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { collegeLogoUrl } from "@/lib/appwrite/client";
import { collegeBySlug } from "@/data/colleges";
import type { MedalKind } from "@/lib/appwrite/types";

/** Filter / choice chip. Selected = Paper fill with Ink text. */
export function Chip({
  selected,
  onClick,
  children,
  ...rest
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`text-caption inline-flex h-[34px] items-center rounded-full border px-3.5 font-bold ${
        selected ? "bg-fg text-bg border-fg" : "border-line bg-bg text-fg-2 hover:bg-fg/10"
      }`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Empty state: says what is missing and when it fills in. No fake rows. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="bg-bg-2 border-line rounded-2 border p-4">
      <p className="text-body font-bold">{title}</p>
      {children ? <div className="text-fg-2 text-body mt-1">{children}</div> : null}
    </div>
  );
}

/** College logo, or its initials in a circle until a logo is uploaded. */
export function CollegeBadge({
  slug,
  logoFileId,
  size = 28,
}: {
  slug: string;
  logoFileId?: string | null;
  size?: number;
}) {
  const college = collegeBySlug(slug);
  const label = college?.name ?? slug;
  if (logoFileId) {
    return (
      <Image
        src={collegeLogoUrl(logoFileId)}
        alt={`${label} logo`}
        width={size}
        height={size}
        unoptimized
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="bg-line text-fg grid shrink-0 place-items-center rounded-full font-bold"
      style={{ width: size, height: size, fontSize: size >= 40 ? 14 : 12 }}
    >
      {college?.initials ?? slug.slice(0, 2).toUpperCase()}
    </span>
  );
}

const MEDAL_BG: Record<MedalKind, string> = {
  gold: "bg-medal-gold",
  silver: "bg-medal-silver",
  bronze: "bg-medal-bronze",
};

/** Medal count chip: filled with the medal colour, Ink text. Anton stays at 20px or more. */
export function MedalChip({ medal, children }: { medal: MedalKind; children: ReactNode }) {
  return (
    <span
      className={`${MEDAL_BG[medal]} text-ink font-display rounded-1 inline-grid h-[32px] w-[32px] place-items-center text-[20px] leading-none`}
    >
      {children}
    </span>
  );
}

/** Small letter chip for the table header (Montserrat, since Anton is not used below 20px). */
export function MedalKey({ medal, label }: { medal: MedalKind; label: string }) {
  return (
    <span
      className={`${MEDAL_BG[medal]} text-ink text-caption rounded-1 inline-grid h-[22px] w-[32px] place-items-center font-bold`}
      title={medal}
    >
      <span aria-hidden>{label}</span>
      <span className="sr-only">{medal}</span>
    </span>
  );
}

/** Gold diamond for starred matches: outline when off, filled when on. Gold is a fill here, never text. */
export function DiamondStar({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onToggle}
      className="-m-3 grid h-11 w-11 shrink-0 place-items-center"
    >
      <Star
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        className={on ? "text-fg" : "text-fg-3"}
        fill={on ? "var(--color-gold)" : "none"}
      />
    </button>
  );
}

/** Status pill: filled Field Green when positive, outlined otherwise. */
export function StatusPill({ tone, children }: { tone: "good" | "pending"; children: ReactNode }) {
  return (
    <span
      className={`text-caption rounded-1 shrink-0 px-2 py-1 font-bold ${
        tone === "good" ? "bg-green text-white" : "border-fg-3 text-fg-2 border"
      }`}
    >
      {children}
    </span>
  );
}

/** Kicker label: Montserrat bold, tracked, uppercase. */
export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`date-lockup text-caption ${className}`}>{children}</p>;
}
