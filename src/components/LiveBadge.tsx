/** LIVE pill: Paper with Ink text and a pulsing dot. */
export function LiveBadge({ label = "Live" }: { label?: string }) {
  return <span className="live-badge">{label}</span>;
}
