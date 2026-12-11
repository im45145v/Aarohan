import { AthleteLottie } from "./AthleteLottie";

/** Branded loader: the Olympic athlete Lottie. */
export function SlashLoader({
  label = "Loading",
  size = 140,
}: {
  label?: string;
  /** Animation box size in px. */
  size?: number;
}) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-2">
      <AthleteLottie size={size} />
      {label ? (
        <span className="text-fg-2 text-caption font-bold tracking-[var(--tracking-date)] uppercase">
          {label}
        </span>
      ) : null}
    </div>
  );
}
