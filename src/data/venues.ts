/** Venue categories used by the Khelgaon finder chips. `venues.category` stores the id. */
export const VENUE_CATEGORIES = [
  { id: "court", label: "Courts", singular: "Court" },
  { id: "ground", label: "Grounds", singular: "Ground" },
  { id: "food", label: "Food", singular: "Food" },
  { id: "help", label: "Help", singular: "Help" },
] as const;

export type VenueCategoryId = (typeof VENUE_CATEGORIES)[number]["id"];

export function categorySingular(id: string): string {
  return VENUE_CATEGORIES.find((c) => c.id === id)?.singular ?? id;
}
