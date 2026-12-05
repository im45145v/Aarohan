"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "aarohan:starred";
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

/** Starred match IDs, kept on this device. TODO: mirror to Appwrite account prefs for signed-in users. */
export function useStarred() {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const ids: string[] = JSON.parse(raw);
  const toggle = useCallback((id: string) => {
    const current: string[] = JSON.parse(read());
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: ignore */
    }
    listeners.forEach((l) => l());
  }, []);
  return { ids, has: (id: string) => ids.includes(id), toggle };
}
