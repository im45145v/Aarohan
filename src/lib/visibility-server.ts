/**
 * Server-side reads for the page-visibility gate (proxy, sitemap, session
 * route). Plain REST so it runs in the Proxy and in route handlers.
 *
 * Fails closed: if the visibility row or the viewer can't be read, the page
 * is treated as hidden and the viewer as a guest.
 */
import { publicConfig } from "@/config/env";
import { DATABASE_ID, SETTINGS_VISIBILITY_ROW_ID, TABLES } from "@/lib/appwrite/ids";
import { mockTeamIds, rolesFromTeamIds } from "@/lib/auth/roles";
import {
  DEFAULT_VISIBILITY,
  parseVisibility,
  roleOf,
  type Visibility,
  type ViewerRole,
} from "@/lib/visibility";
import { devVisibility } from "@/lib/visibility-dev";

/** First-party cookie carrying the viewer's short-lived Appwrite JWT (set by /api/session). */
export const SESSION_COOKIE = "aarohan_jwt";
/** The Appwrite JWT lives 15 minutes; the cookie is a little shorter. */
export const SESSION_COOKIE_MAX_AGE = 14 * 60;

const { endpoint, projectId } = publicConfig.appwrite;

function headers(jwt?: string): HeadersInit {
  return { "X-Appwrite-Project": projectId, ...(jwt ? { "X-Appwrite-JWT": jwt } : {}) };
}

export async function getVisibilityServer(): Promise<Visibility> {
  const dev = devVisibility();
  if (dev) return dev;
  if (!endpoint || !projectId) return DEFAULT_VISIBILITY;
  try {
    const res = await fetch(
      `${endpoint}/tablesdb/${DATABASE_ID}/tables/${TABLES.settings}/rows/${SETTINGS_VISIBILITY_ROW_ID}`,
      { headers: headers(), cache: "no-store" },
    );
    if (!res.ok) return DEFAULT_VISIBILITY;
    return parseVisibility((await res.json()) as Record<string, unknown>);
  } catch {
    return DEFAULT_VISIBILITY;
  }
}

/** Resolves the viewer's role from the session cookie by asking Appwrite, never by trusting the cookie. */
export async function getViewerRole(cookieValue: string | undefined): Promise<ViewerRole> {
  if (!cookieValue) return "guest";
  // Dev mock sign-in only (the flag is false in production builds).
  if (publicConfig.dev.mockAuth && cookieValue.startsWith("mock:")) {
    return roleOf(true, rolesFromTeamIds(mockTeamIds(cookieValue.slice(5))));
  }
  if (!endpoint || !projectId) return "guest";
  try {
    const me = await fetch(`${endpoint}/account`, { headers: headers(cookieValue), cache: "no-store" });
    if (!me.ok) return "guest";
    const teams = await fetch(`${endpoint}/teams`, { headers: headers(cookieValue), cache: "no-store" });
    const ids = teams.ok
      ? ((await teams.json()) as { teams: { $id: string }[] }).teams.map((t) => t.$id)
      : [];
    return roleOf(true, rolesFromTeamIds(ids));
  } catch {
    return "guest";
  }
}

/** True when Appwrite accepts this JWT (used before the session route stores it). */
export async function jwtIsValid(jwt: string): Promise<boolean> {
  if (!endpoint || !projectId) return false;
  try {
    const res = await fetch(`${endpoint}/account`, { headers: headers(jwt), cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}
