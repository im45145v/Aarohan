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

/** Full-width ribbon bar: all five colours together, in order. */
export function RibbonBar({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`h-1 w-full ${className}`}
      style={{
        background:
          "linear-gradient(90deg, var(--color-ribbon-red) 0 20%, var(--color-ribbon-amber) 20% 40%, var(--color-ribbon-green) 40% 60%, var(--color-ribbon-pink) 60% 80%, var(--color-ribbon-teal) 80%)",
      }}
    />
  );
}
