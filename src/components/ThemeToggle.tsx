"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { setThemeChoice, useResolvedTheme, useThemeChoice, type ThemeChoice } from "@/lib/theme";
import { useHydrated } from "@/lib/useHydrated";

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light theme", Icon: Sun },
  { value: "system", label: "Match system theme", Icon: Monitor },
  { value: "dark", label: "Dark theme", Icon: Moon },
];

/** Desktop nav: light, system and dark. The choice is stored in localStorage. */
export function ThemeToggle() {
  const hydrated = useHydrated();
  const choice = useThemeChoice();
  return (
    <div className="theme-tog glass" role="group" aria-label="Theme">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={hydrated && choice === value}
          onClick={() => setThemeChoice(value)}
        >
          <Icon size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

/** Mobile header: one sun/moon button that flips the theme showing right now. */
export function ThemeFlip() {
  const hydrated = useHydrated();
  const resolved = useResolvedTheme();
  const dark = !hydrated || resolved === "dark";
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setThemeChoice(dark ? "light" : "dark")}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
