/**
 * Dev-only page levels, so screens can be checked without Appwrite.
 * NEXT_PUBLIC_DEV_VISIBILITY="timeline=public,medals=staff" wins; otherwise
 * dev fixtures mode opens every page. Returns null in production builds and
 * whenever neither flag is set (then the real Appwrite row is used).
 */
import { publicConfig } from "@/config/env";
import { PAGE_KEYS, isLevel, parseVisibility, type PageKey, type Visibility } from "./visibility";

export function devVisibility(): Visibility | null {
  const raw = publicConfig.dev.visibility;
  if (raw) {
    const row: Partial<Record<PageKey, string>> = {};
    for (const part of raw.split(",")) {
      const [k, v] = part.split("=").map((x) => x.trim());
      if ((PAGE_KEYS as readonly string[]).includes(k) && isLevel(v)) row[k as PageKey] = v;
    }
    return parseVisibility(row);
  }
  if (publicConfig.dev.fixtures) return { timeline: "public", medals: "public", venues: "public" };
  return null;
}
