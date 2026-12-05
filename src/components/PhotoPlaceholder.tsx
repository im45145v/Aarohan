/**
 * Neutral photography slot. No people.
 * TODO(privacy): real photos may show only participants who ticked
 * consentPublish; until the photo pipeline checks that, keep this placeholder.
 */
export function PhotoPlaceholder({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} (photo coming soon)`}
      className={`border-line-dark bg-charcoal-2 rounded-3 relative overflow-hidden border ${className}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, var(--color-line-dark) 0 1px, transparent 1px 14px)",
        }}
      />
      <span className="text-text-3 text-caption absolute bottom-3 left-3 font-bold tracking-[var(--tracking-date)] uppercase">
        {label}
      </span>
    </div>
  );
}
