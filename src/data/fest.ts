/**
 * Fixed facts about the fest. Copy on the site reads from here so dates and
 * the venue are written down once.
 */
export const FEST = {
  name: "Aarohan 3.0",
  host: "IIM Ranchi",
  tagline: "Three Days. One Arena. Endless Glory.",
  monthLabel: "December 2026",
  /** Fest days, in December 2026. Used for the schedule day tabs. */
  days: [25, 26, 27] as const,
  startDate: "2026-12-25",
  endDate: "2026-12-27",
  venue: "Khelgaon Sports Complex",
  city: "Ranchi",
  timezone: "Asia/Kolkata",
} as const;

export type FestDay = (typeof FEST.days)[number];
