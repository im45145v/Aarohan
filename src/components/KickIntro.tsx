"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Lottie, LottieSubscription } from "lottie-react";

const STORAGE_KEY = "aarohan-kick-intro";
/** Keep in sync with CSS `--kick-ms`. Lottie is 6s @ 30fps; speed 2.5 ≈ 2.4s. */
const INTRO_MS = 2400;
const LOTTIE_SPEED = 2.5;
/** Recolored Iconscout Olympic Athlete (paper/gold/blue/green on night). */
const ATHLETE_SRC = "/animations/olympic-athlete.json";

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
 * One-shot home splash: Iconscout Olympic Athlete Lottie plays (sped up),
 * the stage zooms in, then the overlay peels into the page. Skipped under
 * prefers-reduced-motion. Favicon uses a cleaned still of the same figure —
 * browsers cannot play Lottie in the tab icon.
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
        <Lottie
          src={ATHLETE_SRC}
          autoplay
          loop={false}
          speed={LOTTIE_SPEED}
          className="kick-intro__lottie"
          subscriptions={{
            [LottieSubscription.complete]: finish,
          }}
        />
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
