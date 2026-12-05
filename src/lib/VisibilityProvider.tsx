"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchVisibility } from "@/lib/appwrite/data";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { Roles } from "@/lib/auth/roles";
import { useHydrated } from "@/lib/useHydrated";
import {
  DEFAULT_VISIBILITY,
  canViewHref,
  levelForHref,
  roleOf,
  type ViewerRole,
  type Visibility,
  type VisibilityLevel,
} from "@/lib/visibility";

const REFRESH_MS = 60_000;

interface Ctx {
  visibility: Visibility;
  loaded: boolean;
  refresh: () => Promise<void>;
}

const VisibilityContext = createContext<Ctx | null>(null);

/** Loads the page levels once for the whole app (the row is public, so this works signed out). */
export function VisibilityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ visibility: Visibility; loaded: boolean }>({
    visibility: DEFAULT_VISIBILITY,
    loaded: false,
  });

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetchVisibility().then((visibility) => !cancelled && setState({ visibility, loaded: true }));
    void load();
    const id = setInterval(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ...state,
      refresh: async () => setState({ visibility: await fetchVisibility(), loaded: true }),
    }),
    [state],
  );
  return <VisibilityContext.Provider value={value}>{children}</VisibilityContext.Provider>;
}

export interface NavState {
  /** False until both the session and the page levels have loaded. Menus show only Home and Dashboard until then. */
  ready: boolean;
  role: ViewerRole;
  roles: Roles;
  signedIn: boolean;
  visibility: Visibility;
  /** Can this viewer see the page behind `href`? Ungated hrefs are always true. False until ready. */
  canSee: (href: string) => boolean;
  /** Level of the gated page behind `href`, or null. */
  levelOf: (href: string) => VisibilityLevel | null;
  refresh: () => Promise<void>;
}

/**
 * The one hook that drives server-matching UI decisions: menus, links, the
 * tab badge and the admin bar. Serves the not-ready state until hydrated so
 * it matches the server HTML.
 */
export function useNavState(): NavState {
  const ctx = useContext(VisibilityContext);
  if (!ctx) throw new Error("useNavState must be used inside <VisibilityProvider>");
  const auth = useAuth();
  const hydrated = useHydrated();
  const ready = hydrated && ctx.loaded && auth.status !== "loading";
  const visibility = ready ? ctx.visibility : DEFAULT_VISIBILITY;
  const signedIn = auth.status === "user";
  const role = roleOf(signedIn, auth.roles);
  return useMemo(
    () => ({
      ready,
      role,
      roles: auth.roles,
      signedIn,
      visibility,
      canSee: (href) => ready && canViewHref(href, role, visibility),
      levelOf: (href) => levelForHref(href, visibility),
      refresh: ctx.refresh,
    }),
    [ready, role, auth.roles, signedIn, visibility, ctx.refresh],
  );
}
