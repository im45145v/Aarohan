/** Five short slanted strokes: the only place the ribbon colours appear. */
export function SlashMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`slashmark ${className}`}>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/** Anton wordmark with the slash mark beside it. */
export function Wordmark({ size = 24, slanted = true }: { size?: number; slanted?: boolean }) {
  return (
    <span className="wm" style={{ fontSize: size }}>
      <span className={slanted ? "it" : undefined}>Aarohan 3.0</span>
      <SlashMark />
    </span>
  );
}

/** Branded loader: the slash mark's strokes rise in turn. */
export function SlashLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-start gap-3">
      <SlashMark className="slash-loader" />
      <span className="text-fg-2 text-caption font-bold tracking-[var(--tracking-date)] uppercase">
        {label}
      </span>
    </div>
  );
}
