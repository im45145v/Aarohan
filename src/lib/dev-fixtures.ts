/**
 * Dev-only sample data, used when NEXT_PUBLIC_DEV_FIXTURES=1 (never in a
 * production build). Lets the screens be checked with data in them without
 * writing anything to Appwrite. Names and scores are made up.
 */
import type {
  CollegeRow,
  EventRow,
  PaymentRow,
  PaymentSettings,
  RegistrationRow,
  ResultRow,
  VenueRow,
} from "./appwrite/types";

const T = "2026-12-05T00:00:00.000Z";
const base = { $createdAt: T, $updatedAt: "2026-12-26T10:35:00.000Z" };
const at = (day: number, hhmm: string) => `2026-12-${day}T${hhmm}:00+05:30`;

export const FIXTURE_VENUES: VenueRow[] = [
  {
    $id: "v1",
    ...base,
    name: "Indoor Hall",
    category: "court",
    sport: "Badminton, Table Tennis",
    mapX: 20,
    mapY: 30,
    slug: "indoor-hall",
    mapsUrl: null,
  },
  {
    $id: "v2",
    ...base,
    name: "Court 2",
    category: "court",
    sport: "Basketball",
    mapX: 62,
    mapY: 34,
    slug: "court-2",
  },
  {
    $id: "v3",
    ...base,
    name: "Main Ground",
    category: "ground",
    sport: "Football, Cricket",
    mapX: 78,
    mapY: 52,
    slug: "main-ground",
  },
  {
    $id: "v4",
    ...base,
    name: "Ground 3",
    category: "ground",
    sport: "Volleyball, Throwball",
    mapX: 22,
    mapY: 62,
    slug: "ground-3",
  },
  {
    $id: "v5",
    ...base,
    name: "Food Court",
    category: "food",
    sport: null,
    mapX: 45,
    mapY: 84,
    slug: "food-court",
  },
  {
    $id: "v6",
    ...base,
    name: "Help Desk",
    category: "help",
    sport: null,
    mapX: 40,
    mapY: 14,
    slug: "help-desk",
  },
];

export const FIXTURE_EVENTS: EventRow[] = [
  {
    $id: "e1",
    ...base,
    sport: "basketball-men",
    day: 26,
    start: at(26, "13:30"),
    venueId: "court-2",
    status: "live",
    homeCollegeId: "raipur",
    awayCollegeId: "guwahati",
    homeScore: 42,
    awayScore: 38,
    round: "Semi 1",
    progress: "Q3",
  },
  {
    $id: "e2",
    ...base,
    sport: "badminton-women",
    day: 26,
    start: at(26, "13:45"),
    venueId: "indoor-hall",
    status: "live",
    homeCollegeId: "bodh-gaya",
    awayCollegeId: "ranchi",
    homeScore: 1,
    awayScore: 0,
    round: "QF",
    progress: "Set 2",
  },
  {
    $id: "e3",
    ...base,
    sport: "volleyball-women",
    day: 26,
    start: at(26, "14:30"),
    venueId: "ground-3",
    status: "scheduled",
    homeCollegeId: "sambalpur",
    awayCollegeId: "raipur",
    round: "Group A",
  },
  {
    $id: "e4",
    ...base,
    sport: "chess",
    day: 26,
    start: at(26, "15:30"),
    venueId: "indoor-hall",
    status: "scheduled",
    title: "Round 4",
  },
  ...Array.from({ length: 3 }, (_, i): EventRow => ({
    $id: `c${i}`,
    ...base,
    sport: ["football-men", "throwball-women", "table-tennis"][i],
    day: 26,
    start: at(26, `0${9 + i}:00`),
    venueId: ["main-ground", "ground-3", "indoor-hall"][i],
    status: "completed",
    homeCollegeId: ["ranchi", "guwahati", "sambalpur"][i],
    awayCollegeId: ["raipur", "bodh-gaya", "ranchi"][i],
    homeScore: [2, 15, 3][i],
    awayScore: [1, 11, 1][i],
    round: "Group B",
  })),
  {
    $id: "e5",
    ...base,
    sport: "athletics",
    day: 25,
    start: at(25, "09:00"),
    venueId: "main-ground",
    status: "scheduled",
    title: "100 m heats",
  },
  {
    $id: "e6",
    ...base,
    sport: "cricket-men",
    day: 27,
    start: at(27, "10:00"),
    venueId: "main-ground",
    status: "scheduled",
    homeCollegeId: "ranchi",
    awayCollegeId: "sambalpur",
    round: "Final",
  },
];

export const FIXTURE_COLLEGES: CollegeRow[] = [];

// Raipur 5/4/2 (11), Ranchi 4/3/4 (11), Guwahati 3/3/3, Sambalpur 2/2/3, Bodh Gaya 1/3/3
const MEDAL_PLAN: Record<string, [number, number, number]> = {
  raipur: [5, 4, 2],
  ranchi: [4, 3, 4],
  guwahati: [3, 3, 3],
  sambalpur: [2, 2, 3],
  "bodh-gaya": [1, 3, 3],
};
export const FIXTURE_RESULTS: ResultRow[] = Object.entries(MEDAL_PLAN).flatMap(([collegeId, counts], ci) =>
  (["gold", "silver", "bronze"] as const).flatMap((medal, mi) =>
    Array.from({ length: counts[mi] }, (_, i): ResultRow => ({
      $id: `r-${collegeId}-${medal}-${i}`,
      ...base,
      eventId: `fx-${ci}-${mi}-${i}`,
      collegeId,
      medal,
      published: true,
    })),
  ),
);

export const FIXTURE_REGISTRATION: RegistrationRow = {
  $id: "reg0142",
  ...base,
  userId: "mock-user",
  collegeId: "sambalpur",
  name: "Test Participant",
  rollNo: "2024001",
  phone: "+91 9876543210",
  email: "test@example.com",
  gender: "female",
  sports: ["badminton-women", "table-tennis"],
  status: "approved",
  createdAt: "2024-11-01T10:00:00.000+00:00",
};
export const FIXTURE_REGISTRATION_PENDING: RegistrationRow = { ...FIXTURE_REGISTRATION, status: "pending" };
export const FIXTURE_PAYMENT: PaymentRow = {
  $id: "pay1",
  ...base,
  registrationId: "reg0142",
  mode: "sbi_epay",
  amount: 942.82,
  status: "pending",
  sbiOrderNo: "pay1",
  submittedAt: "2026-12-15T10:30:00Z",
};
export const FIXTURE_SETTINGS: PaymentSettings = {
  activeMode: "sbi_epay",
  upiId: "fixture@example",
  payeeName: "Fixture Payee",
  amount: 942.82,
  razorpayEnabled: false,
  sbiEpayEnabled: true,
  instructions: "You will be redirected to SBI ePay to complete the registration fee securely.",
  upiNote: "Aarohan 3.0",
};

/** POC/admin list fixtures. Primary label is the account name, never the email. */
export const FIXTURE_POC_REGISTRATIONS = [
  {
    $id: "reg-poc-1",
    $createdAt: T,
    $updatedAt: T,
    userId: "user-anjali",
    collegeId: "sambalpur",
    collegeSlug: "sambalpur",
    rollNo: "2024001",
    phone: "+91 9876543210",
    email: "anjali@example.com",
    sports: ["badminton-women", "table-tennis"],
    status: "pending" as const,
    approvedBy: null,
    createdAt: "2026-11-01T10:00:00.000+00:00",
    payment: null,
    participantName: "Anjali Sharma",
  },
  {
    $id: "reg-poc-2",
    $createdAt: T,
    $updatedAt: T,
    userId: "user-rohan",
    collegeId: "ranchi",
    collegeSlug: "ranchi",
    rollNo: "2024112",
    phone: "+91 9123456780",
    email: "rohan@example.com",
    sports: ["football"],
    status: "pending" as const,
    approvedBy: null,
    createdAt: "2026-11-02T10:00:00.000+00:00",
    payment: {
      ...FIXTURE_PAYMENT,
      $id: "pay-poc-2",
      registrationId: "reg-poc-2",
      status: "verified" as const,
    },
    participantName: "Rohan Mehta",
  },
];
