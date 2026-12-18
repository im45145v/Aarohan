"use client";

/**
 * Session state for the whole app, backed by Appwrite Auth (web SDK).
 * Sign-in is passwordless: an emailed 6-digit code (createEmailToken, then
 * createSession) or a magic link (createMagicURLToken, callback at
 * /auth/callback on NEXT_PUBLIC_SITE_URL). Public pages never need a session.
 *
 * Dev only: NEXT_PUBLIC_AUTH_MOCK=1 swaps the Appwrite calls for local fakes
 * (OTP 123456) so the flow can be tried without sending any email.
 */
import { ID } from "appwrite";
import { useRouter } from "next/navigation";
import { useHydrated } from "@/lib/useHydrated";
import { pageForPath } from "@/lib/visibility";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { publicConfig } from "@/config/env";
import { getAppwrite } from "@/lib/appwrite/client";
import { isTestAccount, testLoginSecret } from "@/lib/appwrite/test-login";
import { NO_ROLES, rolesFromTeamIds, mockTeamIds, type Roles } from "./roles";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthApi {
  status: "loading" | "guest" | "user";
  user: SessionUser | null;
  roles: Roles;
  /** Emails a 6-digit code. Resolves with the userId needed by verifyOtp. */
  requestOtp(email: string): Promise<string>;
  verifyOtp(userId: string, code: string): Promise<void>;
  /** Emails a sign-in link that lands on /auth/callback. */
  requestMagicLink(email: string, next?: string): Promise<void>;
  /** Called by /auth/callback with the userId and secret from the link. */
  completeSession(userId: string, secret: string): Promise<void>;
  setDisplayName(name: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthApi | null>(null);

const MOCK_KEY = "aarohan:mock-session";
const MOCK_CODE = "123456";
const TEST_PREFIX = "test:";

function mockRoles(email: string): Roles {
  return rolesFromTeamIds(mockTeamIds(email));
}

interface Loaded {
  status: "loading" | "guest" | "user";
  user: SessionUser | null;
  roles: Roles;
}

async function loadSession(): Promise<Loaded> {
  if (publicConfig.dev.mockAuth) {
    const email = window.sessionStorage.getItem(MOCK_KEY) || publicConfig.dev.mockSignedInAs;
    if (!email) return { status: "guest", user: null, roles: NO_ROLES };
    const name =
      window.sessionStorage.getItem(`${MOCK_KEY}:name`) ??
      (publicConfig.dev.mockSignedInAs ? "Test Participant" : "");
    return { status: "user", user: { id: "mock-user", name, email }, roles: mockRoles(email) };
  }
  const aw = getAppwrite();
  if (!aw) return { status: "guest", user: null, roles: NO_ROLES };
  try {
    const me = await aw.account.get();
    let roles = NO_ROLES;
    try {
      const teams = await aw.teams.list();
      roles = rolesFromTeamIds(teams.teams.map((t) => t.$id));
    } catch {
      /* no team access: treat as participant */
    }
    return { status: "user", user: { id: me.$id, name: me.name, email: me.email }, roles };
  } catch {
    return { status: "guest", user: null, roles: NO_ROLES };
  }
}

const SYNC_AT_KEY = "aarohan:session-synced-at";
const SYNC_EVERY_MS = 10 * 60 * 1000;
const COOKIE_LIFE_MS = 13 * 60 * 1000;

/**
 * Mirrors the session into a short-lived first-party cookie (see
 * /api/session) so the proxy can decide who may open a page. Returns true when
 * it stored a cookie.
 */
async function syncServerSession(user: SessionUser | null): Promise<boolean> {
  try {
    if (!user) {
      if (window.localStorage.getItem(SYNC_AT_KEY)) {
        await fetch("/api/session", { method: "DELETE" });
        window.localStorage.removeItem(SYNC_AT_KEY);
      }
      return false;
    }
    let body: Record<string, string>;
    if (publicConfig.dev.mockAuth) body = { mock: user.email };
    else {
      const aw = getAppwrite();
      if (!aw) return false;
      body = { jwt: (await aw.account.createJWT()).jwt };
    }
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) window.localStorage.setItem(SYNC_AT_KEY, String(Date.now()));
    return res.ok;
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Loaded>({ status: "loading", user: null, roles: NO_ROLES });

  const refresh = useCallback(async () => setState(await loadSession()), []);

  useEffect(() => {
    let cancelled = false;
    loadSession().then((s) => !cancelled && setState(s));
    return () => {
      cancelled = true;
    };
  }, []);

  const router = useRouter();
  const userKey = state.user?.id ?? "";
  useEffect(() => {
    if (state.status === "loading") return;
    const user = state.status === "user" ? state.user : null;
    const previous = Number(window.localStorage.getItem(SYNC_AT_KEY) ?? 0);
    const wasStale = Date.now() - previous > COOKIE_LIFE_MS;
    let cancelled = false;
    void syncServerSession(user).then((stored) => {
      // Opened a gated URL with an expired cookie: ask the server again, once.
      if (stored && wasStale && !cancelled && pageForPath(window.location.pathname)) router.refresh();
    });
    if (!user) return () => void (cancelled = true);
    const id = setInterval(() => void syncServerSession(user), SYNC_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status, userKey, router]);

  const api = useMemo<AuthApi>(() => {
    const mock = publicConfig.dev.mockAuth;
    const need = () => {
      const aw = getAppwrite();
      if (!aw) throw new Error("Sign-in is not configured yet.");
      return aw;
    };
    return {
      ...state,
      async requestOtp(email) {
        if (mock) return `mock:${email}`;
        if (await isTestAccount(email)) return `${TEST_PREFIX}${email}`;
        const token = await need().account.createEmailToken({ userId: ID.unique(), email });
        return token.userId;
      },
      async verifyOtp(userId, code) {
        if (mock) {
          if (code !== MOCK_CODE) throw new Error("That code is not right.");
          window.sessionStorage.setItem(MOCK_KEY, userId.replace(/^mock:/, ""));
        } else if (userId.startsWith(TEST_PREFIX)) {
          const t = await testLoginSecret(userId.slice(TEST_PREFIX.length), code);
          await need().account.createSession({ userId: t.userId, secret: t.secret });
        } else {
          await need().account.createSession({ userId, secret: code.trim() });
        }
        await refresh();
      },
      async requestMagicLink(email, next = "/dashboard") {
        if (mock) return;
        const url = `${publicConfig.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;
        await need().account.createMagicURLToken({ userId: ID.unique(), email, url });
      },
      async completeSession(userId, secret) {
        await need().account.createSession({ userId, secret });
        await refresh();
      },
      async setDisplayName(name) {
        if (mock) window.sessionStorage.setItem(`${MOCK_KEY}:name`, name);
        else await need().account.updateName({ name });
        await refresh();
      },
      async signOut() {
        if (mock) {
          window.sessionStorage.removeItem(MOCK_KEY);
          window.sessionStorage.removeItem(`${MOCK_KEY}:name`);
        } else {
          try {
            await need().account.deleteSession({ sessionId: "current" });
          } catch {
            /* already signed out */
          }
        }
        await refresh();
      },
    };
  }, [state, refresh]);

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

/**
 * Consumers inside a Suspense boundary can hydrate after the session has
 * loaded. Serving the "loading" state until this consumer has hydrated keeps
 * it identical to the server HTML, so there is no hydration mismatch.
 */
export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  const hydrated = useHydrated();
  const masked = useMemo(
    () => (ctx ? { ...ctx, status: "loading" as const, user: null, roles: NO_ROLES } : null),
    [ctx],
  );
  if (!ctx || !masked) throw new Error("useAuth must be used inside <AuthProvider>");
  return hydrated ? ctx : masked;
}

export function initialsOf(user: SessionUser | null): string {
  if (!user) return "";
  const source = user.name.trim() || user.email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase();
}
