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
