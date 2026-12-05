/**
 * Participating IIMs. `slug` drives the Appwrite POC team ID (`poc-<slug>`).
 * Logos are uploaded later by each college's POC through the
 * `set-college-logo` function into the `college-logos` bucket.
 */
export interface College {
  slug: string;
  name: string;
  shortName: string;
}

export const COLLEGES = [
  { slug: "bodh-gaya", name: "IIM Bodh Gaya", shortName: "Bodh Gaya" },
  { slug: "guwahati", name: "IIM Guwahati", shortName: "Guwahati" },
  { slug: "raipur", name: "IIM Raipur", shortName: "Raipur" },
  { slug: "ranchi", name: "IIM Ranchi", shortName: "Ranchi" },
  { slug: "sambalpur", name: "IIM Sambalpur", shortName: "Sambalpur" },
] as const satisfies readonly College[];

export type CollegeSlug = (typeof COLLEGES)[number]["slug"];

export const pocTeamId = (slug: string) => `poc-${slug}`;
export const ADMINS_TEAM_ID = "admins";
