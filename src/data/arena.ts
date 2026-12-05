import { PHOTO_ATHLETICS, PHOTO_CHESS, PHOTO_COURT, PHOTO_TEAM, type PlaceholderPhoto } from "./placeholders";

/** The four groups on Home's "Explore the arena", read from the sports list in sports.ts. */
export interface ArenaGroup {
  key: "athletics" | "court" | "field" | "mind";
  title: string;
  /** Sport names, as in SPORTS. */
  sports: string[];
  /** CSS class that sets the slanted edge colour. */
  edge: "e1" | "e2" | "e3" | "e4";
  photo: PlaceholderPhoto;
}

export const ARENA_GROUPS: ArenaGroup[] = [
  { key: "athletics", title: "Athletics", sports: ["Athletics"], edge: "e1", photo: PHOTO_ATHLETICS },
  {
    key: "court",
    title: "Court sports",
    sports: ["Badminton", "Basketball", "Volleyball", "Throwball", "Lawn Tennis", "Table Tennis", "Futsal"],
    edge: "e2",
    photo: PHOTO_COURT,
  },
  { key: "field", title: "Field sports", sports: ["Cricket", "Football"], edge: "e3", photo: PHOTO_TEAM },
  { key: "mind", title: "Mind", sports: ["Chess"], edge: "e4", photo: PHOTO_CHESS },
];
