import {
  CalendarDays,
  CircleUser,
  ClipboardPen,
  House,
  LogIn,
  LogOut,
  MapPin,
  Medal,
  ScanLine,
  Settings,
  ShieldCheck,
  Ticket,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * The one place that maps a menu route to its icon, so the whole set can be
 * swapped here. Ludo's spec: Lucide, 2px stroke, round caps, colour comes from
 * currentColor (never a ribbon colour). Sizes: 22 in the mobile tab bar, 20 in
 * the desktop side menu. A label always sits beside or under the icon.
 */
export const SIGN_OUT_ROUTE = "action:sign-out";

const ROUTE_ICONS: Record<string, LucideIcon> = {
  "/": House,
  "/schedule": CalendarDays,
  "/medals": Medal,
  "/venues": MapPin,
  "/dashboard": CircleUser,
  "/register": ClipboardPen,
  "/dashboard#pass": Ticket,
  "/admin/check-in": ScanLine,
  "/admin/results": Trophy,
  "/admin/payments": Wallet,
  "/poc": Users,
  "/admin": ShieldCheck,
  "/admin/settings": Settings,
  "/sign-in": LogIn,
  [SIGN_OUT_ROUTE]: LogOut,
};

export function NavIcon({ route, size = 20 }: { route: string; size?: 20 | 22 }) {
  const Icon = ROUTE_ICONS[route] ?? House;
  return <Icon size={size} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />;
}
