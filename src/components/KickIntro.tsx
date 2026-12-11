"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "aarohan-kick-intro";
/** Total authored sequence length — keep in sync with CSS `--kick-ms`. */
const INTRO_MS = 2400;

function shouldPlayIntro(): boolean {
  try {
    if (window.sessionStorage.getItem(STORAGE_KEY)) return false;
  } catch {
    /* storage blocked — still allow one play this visit */
  }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function markSeen() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* ignore */
  }
}

function subscribeNoop() {
  return () => {};
}

/**
 * One-shot home splash: silhouette kicks a ball, camera zooms into the strike,
 * then the overlay peels away into the page. Pure CSS timeline + light JS for
 * skip / session gate / reduced-motion. Decorative — skipped entirely when
 * prefers-reduced-motion is set.
 */
export function KickIntro() {
  const wantsPlay = useSyncExternalStore(subscribeNoop, shouldPlayIntro, () => false);
  const [dismissed, setDismissed] = useState(false);
  const finished = useRef(false);
  const active = wantsPlay && !dismissed;

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    markSeen();
    setDismissed(true);
  };

  useLayoutEffect(() => {
    if (!wantsPlay || dismissed) {
      document.documentElement.removeAttribute("data-kick-intro");
      document.documentElement.style.removeProperty("overflow");
      return;
    }
    document.documentElement.dataset.kickIntro = "playing";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.removeAttribute("data-kick-intro");
      document.documentElement.style.removeProperty("overflow");
    };
  }, [wantsPlay, dismissed]);

  useEffect(() => {
    if (!active) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(finish, INTRO_MS);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="kick-intro" role="dialog" aria-modal="true" aria-label="Aarohan opening sequence">
      <div className="kick-intro__stage" aria-hidden="true">
        <div className="kick-intro__pitch" />
        <svg className="kick-intro__scene" viewBox="0 0 360 220" fill="none">
          {/* Player — geometric silhouette, kicking leg rotates from the hip */}
          <g className="kick-intro__player">
            <circle cx="128" cy="62" r="14" fill="currentColor" />
            <path
              d="M118 78c2 28 6 46 10 62h18c2-18 4-40 2-62l-8-4-22 4z"
              fill="currentColor"
            />
            {/* Plant leg */}
            <path d="M136 138l6 46h12l-2-48-16 2z" fill="currentColor" />
            {/* Kicking leg (group rotates) */}
            <g className="kick-intro__leg">
              <path d="M140 132c18 8 36 22 48 38l-10 10c-14-14-30-26-46-32l8-16z" fill="currentColor" />
              <path d="M178 168l22 18-8 10-24-16 10-12z" fill="currentColor" />
            </g>
            <path d="M122 92l-28 18 6 10 30-14-8-14z" fill="currentColor" />
          </g>
          {/* Ball */}
          <g className="kick-intro__ball">
            <circle cx="214" cy="178" r="14" fill="var(--color-paper)" />
            <path
              d="M214 164v28M200 178h28M205 168l18 20M223 168l-18 20"
              stroke="var(--color-charcoal)"
              strokeWidth="1.5"
              opacity="0.45"
            />
          </g>
        </svg>
        <div className="kick-intro__flare" />
      </div>

      <p className="kick-intro__brand">
        <span className="d it">Aarohan 3.0</span>
        <span className="slashmark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </p>

      <button type="button" className="kick-intro__skip" onClick={finish}>
        Skip
      </button>
    </div>
  );
}
