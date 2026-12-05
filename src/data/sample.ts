/** Sample fixtures for Home's "Three days" preview. Not the real schedule; Home labels it "Sample fixtures". */
export interface SampleDay {
  day: number;
  weekday: string;
  items: { time: string; title: string }[];
}

export const SAMPLE_DAYS: SampleDay[] = [
  {
    day: 25,
    weekday: "Friday",
    items: [
      { time: "08:00", title: "Opening ceremony" },
      { time: "09:30", title: "Athletics heats" },
      { time: "11:00", title: "Football, group stage" },
    ],
  },
  {
    day: 26,
    weekday: "Saturday",
    items: [
      { time: "08:30", title: "Cricket, league" },
      { time: "10:00", title: "Badminton (W)" },
      { time: "14:00", title: "Basketball semis" },
    ],
  },
  {
    day: 27,
    weekday: "Sunday",
    items: [
      { time: "09:00", title: "Finals across courts" },
      { time: "15:00", title: "Athletics finals" },
      { time: "18:00", title: "Medal ceremony" },
    ],
  },
];
