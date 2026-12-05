import { canView, GATED_PAGES, type ViewerRole, type Visibility } from "@/lib/visibility";

export interface NavItem {
  href: string;
  label: string;
  /** Who the item is for. Default: everyone allowed by page visibility. */
  audience?: "admin" | "staff";
}

const HOME: NavItem = { href: "/", label: "Home" };
const DASHBOARD: NavItem = { href: "/dashboard", label: "Dashboard" };
const REGISTER: NavItem = { href: "/register", label: "Register" };

/** Schedule, Medals, Venues in fixed order. Each is dropped when the viewer can't see the page. */
function visiblePages(role: ViewerRole, v: Visibility): NavItem[] {
  return GATED_PAGES.filter((p) => canView(role, v[p.key])).map((p) => ({ href: p.href, label: p.label }));
}

/**
 * Mobile bottom tab bar. Order is fixed: Home, Schedule, Medals, Venues,
 * Dashboard. Hidden tabs are removed (never greyed out) and the rest share the
 * width. Home and Dashboard always stay; signed-out viewers get Home plus
 * Sign in. Until the session and levels have loaded: Home and Dashboard.
 */
export function buildTabs(opts: { ready: boolean; role: ViewerRole; visibility: Visibility }): NavItem[] {
  if (!opts.ready) return [HOME, DASHBOARD];
  return [HOME, ...visiblePages(opts.role, opts.visibility), opts.role === "guest" ? REGISTER : DASHBOARD];
}

/** Desktop side menu, main section. Follows the same visibility rules as the tab bar. */
export function buildMainMenu(opts: { ready: boolean; role: ViewerRole; visibility: Visibility }): NavItem[] {
  if (!opts.ready) return [HOME];
  const items = [HOME, ...visiblePages(opts.role, opts.visibility)];
  if (opts.role !== "guest") items.push(DASHBOARD);
  items.push({ href: "/register", label: "Register" });
  if (opts.role !== "guest") items.push({ href: "/dashboard#pass", label: "My pass" });
  return items;
}

const STAFF_ITEMS: NavItem[] = [
  { href: "/admin/check-in", label: "Check-in", audience: "staff" },
  { href: "/admin/schedule", label: "Schedule", audience: "admin" },
  { href: "/admin/venues", label: "Venues", audience: "admin" },
  { href: "/admin/payments", label: "Payments", audience: "admin" },
  { href: "/poc", label: "POC approvals", audience: "staff" },
  { href: "/admin", label: "Admin", audience: "admin" },
  { href: "/admin/settings", label: "Settings", audience: "admin" },
];

/** Staff section: admins see everything; a college POC sees POC approvals only. */
export function buildStaffMenu(role: ViewerRole): NavItem[] {
  if (role === "admin") return STAFF_ITEMS;
  if (role === "staff") return STAFF_ITEMS.filter((i) => i.audience === "staff");
  return [];
}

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
