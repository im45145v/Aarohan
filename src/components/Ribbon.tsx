/** The motion ribbon: always all five colours together, as streaks. */
export function RibbonStreaks({ moving = false, className = "" }: { moving?: boolean; className?: string }) {
  return (
    <div aria-hidden className={`ribbon-streaks ${moving ? "is-moving" : ""} ${className}`}>
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

/** Branded loader: the five ribbon streaks sweep together. */
export function RibbonLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-start gap-3">
      <RibbonStreaks moving className="w-40" />
      <span className="text-text-2 text-caption font-bold tracking-[var(--tracking-date)] uppercase">
        {label}
      </span>
    </div>
  );
}
