/**
 * Page visibility: who may see the Schedule, Medals and Venues pages.
 *
 * Levels, lowest reach first:
 * - hidden        admins only (the default)
 * - staff         admins and any college POC (member of a `poc-*` team)
 * - participants  any signed-in user
 * - public        everyone
 *
 * Below the chosen level the page does not exist: no menu item, no links, and
 * its URL is a plain 404. The same levels are written to the events, venues and
 * results read permissions in Appwrite (see visibility-sync.ts), so the data
 * is protected even if a client ignores this file.
 *
 * Pure module: no Appwrite or React imports, shared by server checks, menus,
 * links, the tab badge and the admin bar.
 */
import type { Roles } from "@/lib/auth/roles";

export const VISIBILITY_LEVELS = ["hidden", "staff", "participants", "public"] as const;
export type VisibilityLevel = (typeof VISIBILITY_LEVELS)[number];

export type PageKey = "timeline" | "medals" | "venues";
export const PAGE_KEYS: readonly PageKey[] = ["timeline", "medals", "venues"];

export interface PageInfo {
  key: PageKey;
  label: string;
  /** Top-level route. Sub-routes (e.g. /venues/[slug]) share the page's level. */
  href: string;
}

/** Order matches the tab bar: Schedule, Medals, Venues. */
export const GATED_PAGES: readonly PageInfo[] = [
  { key: "timeline", label: "Schedule", href: "/schedule" },
  { key: "medals", label: "Medals", href: "/medals" },
  { key: "venues", label: "Venues", href: "/venues" },
];

export type Visibility = Record<PageKey, VisibilityLevel>;

/** Everything hidden: what the site shows until an admin opens pages up. */
export const DEFAULT_VISIBILITY: Visibility = { timeline: "hidden", medals: "hidden", venues: "hidden" };

export type ViewerRole = "admin" | "staff" | "participant" | "guest";

export function isLevel(v: unknown): v is VisibilityLevel {
  return typeof v === "string" && (VISIBILITY_LEVELS as readonly string[]).includes(v);
}

/** Missing or unknown values fall back to hidden, never to a wider level. */
export function parseVisibility(row: Partial<Record<PageKey, unknown>> | null | undefined): Visibility {
  const out = { ...DEFAULT_VISIBILITY };
  if (!row) return out;
  for (const k of PAGE_KEYS) if (isLevel(row[k])) out[k] = row[k];
  return out;
}

/** The highest role wins: admins who are also POCs are admins. */
export function roleOf(signedIn: boolean, roles: Roles): ViewerRole {
  if (!signedIn) return "guest";
  if (roles.isAdmin) return "admin";
  if (roles.isStaff) return "staff";
  return "participant";
}

const RANK: Record<ViewerRole, number> = { guest: 0, participant: 1, staff: 2, admin: 3 };
const NEEDS: Record<VisibilityLevel, number> = { public: 0, participants: 1, staff: 2, hidden: 3 };

export function canView(role: ViewerRole, level: VisibilityLevel): boolean {
  return RANK[role] >= NEEDS[level];
}

/** The page a pathname belongs to, or null for pages that are never gated. */
export function pageForPath(pathname: string): PageInfo | null {
  const path = pathname.split(/[?#]/)[0] ?? "";
  return GATED_PAGES.find((p) => path === p.href || path.startsWith(`${p.href}/`)) ?? null;
}

export function levelForHref(href: string, v: Visibility): VisibilityLevel | null {
  const page = pageForPath(href);
  return page ? v[page.key] : null;
}

/** Can this viewer see the page behind this href? Ungated hrefs are always true. */
export function canViewHref(href: string, role: ViewerRole, v: Visibility): boolean {
  const level = levelForHref(href, v);
  return level === null || canView(role, level);
}

export const LEVEL_LABEL: Record<VisibilityLevel, string> = {
  hidden: "Hidden",
  staff: "Staff",
  participants: "Participants",
  public: "Public",
};

/** Who each level reaches, for the admin settings card. Wording follows Ludo's mock. */
export const LEVEL_REACH: Record<VisibilityLevel, string> = {
  hidden: "Only central admins. Use this while testing.",
  staff: "Central admins and college POCs.",
  participants: "Anyone signed in, plus admins and POCs.",
  public: "Everyone, including visitors who aren't signed in.",
};

/** Text of the bar admins see on a page others can't fully see. Null when the page is public. */
export function adminBarText(level: VisibilityLevel): string | null {
  switch (level) {
    case "hidden":
      return "Hidden. Only admins can see this page.";
    case "staff":
      return "Staff only. Admins and college POCs can see this page.";
    case "participants":
      return "Participants only. Visitors who aren't signed in can't see this page.";
    case "public":
      return null;
  }
}
