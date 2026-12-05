/**
 * The sport events of Aarohan 3.0, split by gender category.
 *
 * This file is the single source of truth for sport IDs. The registration
 * form, the Appwrite `registrations.sports[]` and `events.sport` enums and the
 * schedule all read from it, so edit names here only.
 *
 * Source: the brochure "Sport Events" page (see /docs/brand and the brochure
 * render shared by the committee). Everyone registers individually for every
 * sport, including the "Team Event" sports; a teams collection is on hold.
 *
 * TODO(confirm with Ashish): the brief says 15 sports, but the brochure lists
 * 11 sports that split into 16 entries below. Confirm which entry is dropped
 * or merged (for example Throwball Men) before registration opens.
 * TODO(confirm): Chess, Lawn Tennis and Table Tennis say "Team Event" with no
 * gender split. They are modelled as "open" until the format is confirmed.
 * TODO(confirm): Football is listed as Men and Futsal as Women; check that is final.
 */

export type SportCategory = "men" | "women" | "open";

export interface SportEvent {
  /** Stable ID stored in Appwrite. Never rename once registrations exist. */
  id: string;
  sport: string;
  category: SportCategory;
  /** Brochure label for the format, shown as a caption. */
  format: string;
}

export const SPORT_EVENTS = [
  { id: "athletics-men", sport: "Athletics", category: "men", format: "Men" },
  { id: "athletics-women", sport: "Athletics", category: "women", format: "Women" },
  { id: "badminton-men", sport: "Badminton", category: "men", format: "Men" },
  { id: "badminton-women", sport: "Badminton", category: "women", format: "Women" },
  { id: "basketball-men", sport: "Basketball", category: "men", format: "Men" },
  { id: "basketball-women", sport: "Basketball", category: "women", format: "Women" },
  { id: "chess", sport: "Chess", category: "open", format: "Team Event" },
  { id: "cricket-men", sport: "Cricket", category: "men", format: "Men" },
  { id: "football-men", sport: "Football", category: "men", format: "Men" },
  { id: "futsal-women", sport: "Futsal", category: "women", format: "Women" },
  { id: "lawn-tennis", sport: "Lawn Tennis", category: "open", format: "Team Event" },
  { id: "table-tennis", sport: "Table Tennis", category: "open", format: "Team Event" },
  { id: "throwball-men", sport: "Throwball", category: "men", format: "Men" },
  { id: "throwball-women", sport: "Throwball", category: "women", format: "Women" },
  { id: "volleyball-men", sport: "Volleyball", category: "men", format: "Men" },
  { id: "volleyball-women", sport: "Volleyball", category: "women", format: "Women" },
] as const satisfies readonly SportEvent[];

export type SportEventId = (typeof SPORT_EVENTS)[number]["id"];

export const SPORT_EVENT_IDS: SportEventId[] = SPORT_EVENTS.map((s) => s.id);

/** Distinct sport names in brochure order, for grouping in the UI. */
export const SPORTS: string[] = [...new Set(SPORT_EVENTS.map((s) => s.sport))];

export function sportLabel(id: string): string {
  const s = SPORT_EVENTS.find((e) => e.id === id);
  return s ? `${s.sport} · ${s.format}` : id;
}
