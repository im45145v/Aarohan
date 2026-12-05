import { EyeOff, Globe, Shield, UserCheck, type LucideIcon } from "lucide-react";
import type { VisibilityLevel } from "@/lib/visibility";

/** Level icons, kept in one file so the set can be swapped with the rest of the icons. */
const LEVEL_ICONS: Record<VisibilityLevel, LucideIcon> = {
  hidden: EyeOff,
  staff: Shield,
  participants: UserCheck,
  public: Globe,
};

export function LevelIcon({ level, size = 16 }: { level: VisibilityLevel; size?: number }) {
  const Icon = LEVEL_ICONS[level];
  return <Icon size={size} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />;
}

/** Small badge on a tab or menu row for pages others can't fully see. */
export function HiddenBadge({ size = 16 }: { size?: number }) {
  return (
    <span
      aria-label="Not visible to everyone"
      role="img"
      className="bg-paper text-ink grid place-items-center rounded-full"
      style={{ width: size, height: size }}
    >
      <EyeOff size={Math.round(size * 0.65)} strokeWidth={2.5} aria-hidden="true" />
    </span>
  );
}
