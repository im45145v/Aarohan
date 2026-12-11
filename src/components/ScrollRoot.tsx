"use client";

import { useEffect } from "react";
import { scrollToTarget, startScroll } from "@/lib/scroll/engine";
import { watchReveals } from "@/lib/scroll/reveals";

/**
 * One Lenis + rAF loop for the whole site, plus reveal observers.
 * Mount once in the root layout.
 */
export function ScrollRoot() {
  useEffect(() => {
    document.documentElement.classList.add("js");
    const stopEngine = startScroll();
    const stopReveals = watchReveals(document);

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='#']");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || href === "#") return;
      const el = document.querySelector(href);
      if (!el) return;
      e.preventDefault();
      scrollToTarget(href);
      history.replaceState(null, "", href);
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      stopReveals();
      stopEngine();
    };
  }, []);

  return null;
}
