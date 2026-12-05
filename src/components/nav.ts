export interface NavItem {
  href: string;
  label: string;
}

/** Primary destinations. The bottom tab bar shows these on mobile. */
export const TABS: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/schedule", label: "Schedule" },
  { href: "/medals", label: "Medals" },
  { href: "/venues", label: "Venues" },
  { href: "/dashboard", label: "My pass" },
];
