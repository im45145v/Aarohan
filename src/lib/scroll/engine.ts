import Lenis from "lenis";
import { pinProgress } from "./math";

type FrameFn = (time: number) => void;

const subscribers = new Set<FrameFn>();
let lenis: Lenis | null = null;
let started = false;
let raf = 0;

/** Start once, at app start. Returns a stop function. */
export function startScroll() {
  if (started) return () => stopScroll();
  started = true;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Smoothing is the only change to how the page scrolls; reduced motion turns it off.
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
  }

  const loop = (time: number) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => stopScroll();
}

function stopScroll() {
  cancelAnimationFrame(raf);
  raf = 0;
  lenis?.destroy();
  lenis = null;
  started = false;
  subscribers.clear();
}

export function onFrame(fn: FrameFn) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

/**
 * Run render(p) for one pinned section, only while it's on screen and only when its
 * progress actually moved.
 */
export function drive(section: HTMLElement, render: (p: number, rect: DOMRect, vh: number) => void) {
  let last = -1;
  return onFrame(() => {
    const { p, rect, vh } = pinProgress(section);
    if (rect.bottom < 0 || rect.top > vh) return;
    if (Math.abs(p - last) < 0.00005) return;
    last = p;
    render(p, rect, vh);
  });
}

/** In-page links go through Lenis so they glide instead of jumping. */
export function scrollToTarget(hashOrY: string | number) {
  const target = typeof hashOrY === "number" ? hashOrY : document.querySelector(hashOrY);
  if (target == null) return;
  if (lenis) {
    lenis.scrollTo(target as HTMLElement | number, { duration: 1.6 });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target });
  } else {
    (target as Element).scrollIntoView({ behavior: "smooth" });
  }
}
