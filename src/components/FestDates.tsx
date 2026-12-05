/** "25th, 26th, 27th December 2026" with superscript ordinals, per the type rules. */
export function FestDates({ className = "" }: { className?: string }) {
  return (
    <p className={`date-lockup ${className}`}>
      25<sup>th</sup>, 26<sup>th</sup>, 27<sup>th</sup> December 2026
    </p>
  );
}
