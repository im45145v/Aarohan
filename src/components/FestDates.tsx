/** "25th to 27th December 2026" date lockup: Montserrat bold, tracked 0.12em, superscript ordinals. */
export function FestDates({ className = "" }: { className?: string }) {
  return (
    <p className={`date-lockup text-caption ${className}`}>
      25<sup>th</sup> to 27<sup>th</sup> December 2026
    </p>
  );
}
