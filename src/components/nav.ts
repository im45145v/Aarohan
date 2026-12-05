export interface NavItem {
  href: string;
  label: string;
}

/** Mobile bottom tab bar: exactly these five, in this order. */
export const TABS: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/schedule", label: "Schedule" },
  { href: "/medals", label: "Medals" },
  { href: "/venues", label: "Venues" },
  { href: "/dashboard", label: "Dashboard" },
];

/** Desktop side menu, public section. */
export const MAIN_MENU: NavItem[] = [
  ...TABS,
  { href: "/register", label: "Register" },
  { href: "/dashboard#pass", label: "My pass" },
];

/** Desktop side menu, shown only to POC and admin roles. */
export const STAFF_MENU: NavItem[] = [
  { href: "/admin/results", label: "Results" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/poc", label: "POC approvals" },
  { href: "/admin", label: "Admin" },
  { href: "/admin/settings", label: "Settings" },
];

/** The item whose path is the longest prefix of the current path wins. Hash links are never active. */
export function activeHref(pathname: string, items: NavItem[]): string | null {
  let best: string | null = null;
  for (const item of items) {
    if (item.href.includes("#")) continue;
    const match =
      item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (match && (best === null || item.href.length > best.length)) best = item.href;
  }
  return best;
}
