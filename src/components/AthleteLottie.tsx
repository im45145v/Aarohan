"use client";

import { LottieSvg } from "lottie-react";
import { useSyncExternalStore } from "react";

const ANIMATION_SRC = "/animations/olympic-athlete.json";

function subscribeReducedMotion(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Stick-figure athlete Lottie used for branded loading states. */
export function AthleteLottie({
  size = 140,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <LottieSvg
      src={ANIMATION_SRC}
      autoplay={!reducedMotion}
      loop={!reducedMotion}
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size }}
    />
  );
}
