/**
 * The 15 sport events of Aarohan 3.0, as listed on the official registration
 * form. This file is the single source of truth for sport IDs. The registration
 * form, the Appwrite `registrations.sports[]` and `events.sport` enums and the
 * schedule all read from it, so edit names here only.
 *
 * Everyone registers individually for every sport, including the Team sports;
 * a teams collection is on hold.
 */

export type SportCategory = "men" | "women" | "mixed" | "open";

/** Who may register for an event: men's events, women's events, or open to both. */
export type SportGender = "men" | "women" | "open";

export interface SportEvent {
  /** Stable ID stored in Appwrite. Never rename once registrations exist. */
  id: string;
  sport: string;
  category: SportCategory;
  /** Registration filter: men see men + open, women see women + open. */
  gender: SportGender;
  /** Official form label for the format, shown as a caption. */
  format: string;
}

export const SPORT_EVENTS = [
  { id: "athletics", sport: "Athletics", category: "mixed", gender: "open", format: "Men & Women" },
  { id: "badminton-men", sport: "Badminton", category: "men", gender: "men", format: "Men" },
  { id: "badminton-women", sport: "Badminton", category: "women", gender: "women", format: "Women" },
  { id: "basketball-men", sport: "Basketball", category: "men", gender: "men", format: "Men" },
  { id: "basketball-women", sport: "Basketball", category: "women", gender: "women", format: "Women" },
  { id: "chess", sport: "Chess", category: "open", gender: "open", format: "Team" },
  { id: "cricket-men", sport: "Cricket", category: "men", gender: "men", format: "Men" },
  { id: "football-men", sport: "Football", category: "men", gender: "men", format: "Men" },
  { id: "futsal-women", sport: "Futsal", category: "women", gender: "women", format: "Women" },
  { id: "lawn-tennis", sport: "Lawn Tennis", category: "open", gender: "open", format: "Team" },
  { id: "table-tennis", sport: "Table Tennis", category: "open", gender: "open", format: "Team" },
  { id: "throwball-men", sport: "Throwball", category: "men", gender: "men", format: "Men" },
  { id: "throwball-women", sport: "Throwball", category: "women", gender: "women", format: "Women" },
  { id: "volleyball-men", sport: "Volleyball", category: "men", gender: "men", format: "Men" },
  { id: "volleyball-women", sport: "Volleyball", category: "women", gender: "women", format: "Women" },
] as const satisfies readonly SportEvent[];

export type SportEventId = (typeof SPORT_EVENTS)[number]["id"];

export const SPORT_EVENT_IDS: SportEventId[] = SPORT_EVENTS.map((s) => s.id);

/** Distinct sport names in official-form order, for grouping in the UI. */
export const SPORTS: string[] = [...new Set(SPORT_EVENTS.map((s) => s.sport))];

export function sportLabel(id: string): string {
  const s = SPORT_EVENTS.find((e) => e.id === id);
  return s ? `${s.sport} · ${s.format}` : id;
}

const FORMAT_SHORT: Record<string, string> = { Men: "M", Women: "W", "Men & Women": "M+W", Team: "Team" };

/** Compact label as in the mocks: "Badminton (W)", "Athletics (M+W)", "Chess (Team)". */
export function sportShortLabel(id: string): string {
  const s = SPORT_EVENTS.find((e) => e.id === id);
  if (!s) return id;
  const short = FORMAT_SHORT[s.format];
  return short ? `${s.sport} (${short})` : s.sport;
}

export type RegistrantGender = "male" | "female";

/** The events a person of this gender may register for: their own category plus the open events. */
export function sportsForGender(gender: RegistrantGender): readonly SportEvent[] {
  const own: SportGender = gender === "male" ? "men" : "women";
  return SPORT_EVENTS.filter((s) => s.gender === own || s.gender === "open");
}

export function isSportAllowed(sportId: string, gender: RegistrantGender): boolean {
  return sportsForGender(gender).some((s) => s.id === sportId);
}
