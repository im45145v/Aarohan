const TZ = "Asia/Kolkata";

/** "14:30" in IST (24h), as in the mocks. */
export function timeIST(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  }).format(new Date(iso));
}

export function ordinalSuffix(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
}

/** Parts for "Updated 26<sup>th</sup> Dec, 16:05". */
export function updatedParts(iso: string): { day: number; suffix: string; month: string; time: string } {
  const d = new Date(iso);
  const day = Number(new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: TZ }).format(d));
  const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: TZ }).format(d);
  return { day, suffix: ordinalSuffix(day), month, time: timeIST(iso) };
}

/** The day-of-month in IST for "now", or null outside 25-27 December 2026. */
export function festDayToday(now = new Date()): number | null {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
  const m = /^2026-12-(25|26|27)$/.exec(ymd);
  return m ? Number(m[1]) : null;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
