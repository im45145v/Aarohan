/**
 * Participating IIMs, including host IIM Ranchi (`isHost`). All five appear
 * in the registration college dropdown. `slug` drives the Appwrite POC team
 * ID (`poc-<slug>`). Logos are uploaded later by each college's POC through
 * the `set-college-logo` function into the `college-logos` bucket.
 */
export interface College {
  slug: string;
  name: string;
  shortName: string;
  /** Two letters for the logo badge until a logo is uploaded. */
  initials: string;
  isHost: boolean;
}

export const COLLEGES = [
  { slug: "bodh-gaya", name: "IIM Bodh Gaya", shortName: "Bodh Gaya", initials: "BG", isHost: false },
  { slug: "guwahati", name: "IIM Guwahati", shortName: "Guwahati", initials: "IG", isHost: false },
  { slug: "raipur", name: "IIM Raipur", shortName: "Raipur", initials: "IR", isHost: false },
  { slug: "ranchi", name: "IIM Ranchi", shortName: "Ranchi", initials: "RN", isHost: true },
  { slug: "sambalpur", name: "IIM Sambalpur", shortName: "Sambalpur", initials: "SB", isHost: false },
] as const satisfies readonly College[];

export type CollegeSlug = (typeof COLLEGES)[number]["slug"];

export const pocTeamId = (slug: string) => `poc-${slug}`;
export const ADMINS_TEAM_ID = "admins";

export function collegeBySlug(slug: string | null | undefined) {
  return COLLEGES.find((c) => c.slug === slug);
}
