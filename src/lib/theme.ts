"use client";

import { useSyncExternalStore } from "react";

/**
 * Theme choice. "system" (nothing stored) follows prefers-color-scheme through
 * the CSS in tokens.css. "light" and "dark" write data-theme on <html>, which
 * overrides the system, and are kept in localStorage.
 */
export type ThemeChoice = "light" | "dark" | "system";
export const THEME_KEY = "aarohan-theme";

/** Runs in <head> before first paint so the page never flashes the wrong theme.
 *  Also marks `js` early so Scrolltide reveal targets can hide without a flash of blank content,
 *  and flags the one-shot kick intro so the overlay can cover first paint without a page flash. */
export const THEME_INIT_SCRIPT = `document.documentElement.classList.add("js");try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}try{if(!sessionStorage.getItem("aarohan-kick-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.kickIntro="pending"}catch(e){}`;

const listeners = new Set<() => void>();

function readChoice(): ThemeChoice {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function setThemeChoice(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* storage unavailable: the choice still applies for this visit */
  }
  if (choice === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = choice;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", cb);
    window.removeEventListener("storage", cb);
  };
}

/** The stored choice. "system" on the server and until hydrated. */
export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, readChoice, () => "system");
}

/** The theme actually showing: the stored choice, else the system scheme. Server guess: dark. */
export function useResolvedTheme(): "light" | "dark" {
  const choice = useThemeChoice();
  const systemDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => true,
  );
  return choice === "system" ? (systemDark ? "dark" : "light") : choice;
}
