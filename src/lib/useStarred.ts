"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getAppwrite } from "@/lib/appwrite/client";

const KEY = "aarohan:starred";
const PREFS_KEY = "starred";
const listeners = new Set<() => void>();

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** Starred match IDs, synced to Appwrite account prefs for signed-in users, localStorage for guests. */
export function useStarred() {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const ids: string[] = JSON.parse(raw);
  const { status, user } = useAuth();

  // Sync from Appwrite prefs on sign-in
  useEffect(() => {
    if (status !== "user" || !user) return;
    let cancelled = false;

    async function syncFromRemote() {
      const aw = getAppwrite();
      if (!aw) return;
      try {
        const prefs = await aw.account.getPrefs();
        const remote: string[] = Array.isArray(prefs[PREFS_KEY]) ? prefs[PREFS_KEY] : [];
        const local: string[] = JSON.parse(read());
        // Union of local and remote
        const merged = Array.from(new Set([...local, ...remote]));
        if (!cancelled && JSON.stringify(merged.sort()) !== JSON.stringify(local.sort())) {
          window.localStorage.setItem(KEY, JSON.stringify(merged));
          listeners.forEach((l) => l());
          // Write merged set back to remote
          await aw.account.updatePrefs({ [PREFS_KEY]: merged });
        }
      } catch {
        /* prefs read/write failed: keep local only */
      }
    }

    void syncFromRemote();
    return () => {
      cancelled = true;
    };
  }, [status, user]);

  const toggle = useCallback(
    (id: string) => {
      const current: string[] = JSON.parse(read());
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage blocked: ignore */
      }
      listeners.forEach((l) => l());

      // Also sync to Appwrite for signed-in users
      if (status === "user" && user) {
        const aw = getAppwrite();
        if (aw) {
          void aw.account.updatePrefs({ [PREFS_KEY]: next }).catch(() => {
            /* prefs update failed: local change persists */
          });
        }
      }
    },
    [status, user],
  );

  return { ids, has: (id: string) => ids.includes(id), toggle };
}
