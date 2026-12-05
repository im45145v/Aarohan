/** LIVE badge: Ludo's Paper chip with Ink text and the full ribbon along its bottom edge. */
export function LiveBadge({ label = "Live" }: { label?: string }) {
  return <span className="live-badge">{label}</span>;
}
