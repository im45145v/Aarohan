import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMainMenu, buildStaffMenu, buildTabs } from "@/components/nav";
import { levelReadPermissions, resultPermissions } from "@/lib/appwrite/permissions";
import {
  DEFAULT_VISIBILITY,
  adminBarText,
  canView,
  canViewHref,
  pageForPath,
  parseVisibility,
  type ViewerRole,
  type Visibility,
  type VisibilityLevel,
} from "@/lib/visibility";

const ROLES: ViewerRole[] = ["guest", "participant", "staff", "admin"];
const LEVELS: VisibilityLevel[] = ["hidden", "staff", "participants", "public"];

test("canView: hidden = admins, staff = admins + POCs, participants = signed in, public = everyone", () => {
  const expected: Record<VisibilityLevel, ViewerRole[]> = {
    hidden: ["admin"],
    staff: ["staff", "admin"],
    participants: ["participant", "staff", "admin"],
    public: ["guest", "participant", "staff", "admin"],
  };
  for (const level of LEVELS) {
    for (const role of ROLES)
      assert.equal(canView(role, level), expected[level].includes(role), `${role}/${level}`);
  }
});

test("missing or unknown levels parse to hidden, never wider", () => {
  assert.deepEqual(parseVisibility(null), DEFAULT_VISIBILITY);
  assert.deepEqual(parseVisibility({ venues: "everyone", medals: 3, timeline: "public" }), {
    venues: "hidden",
    medals: "hidden",
    timeline: "public",
  });
});

test("sub-routes share their page's level", () => {
  assert.equal(pageForPath("/venues/indoor-hall")?.key, "venues");
  assert.equal(pageForPath("/schedule?day=26")?.key, "timeline");
  assert.equal(pageForPath("/medals")?.key, "medals");
  assert.equal(pageForPath("/venuesx"), null);
  assert.equal(pageForPath("/dashboard"), null);
  const v: Visibility = { ...DEFAULT_VISIBILITY, venues: "public" };
  assert.equal(canViewHref("/venues/court-2", "guest", v), true);
  assert.equal(canViewHref("/medals", "guest", v), false);
  assert.equal(canViewHref("/register", "guest", v), true);
});

const all = (level: VisibilityLevel): Visibility => ({ timeline: level, medals: level, venues: level });
const labels = (items: { label: string }[]) => items.map((i) => i.label);

test("tab bar: fixed order, hidden tabs removed, Home always, Dashboard or Register last", () => {
  const t = (role: ViewerRole, visibility: Visibility) =>
    labels(buildTabs({ ready: true, role, visibility }));
  assert.deepEqual(t("guest", all("hidden")), ["Home", "Register"]);
  assert.deepEqual(t("participant", all("hidden")), ["Home", "Dashboard"]);
  assert.deepEqual(t("staff", all("hidden")), ["Home", "Dashboard"]);
  assert.deepEqual(t("admin", all("hidden")), ["Home", "Schedule", "Medals", "Venues", "Dashboard"]);
  assert.deepEqual(t("guest", all("public")), ["Home", "Schedule", "Medals", "Venues", "Register"]);
  assert.deepEqual(t("guest", { timeline: "public", medals: "hidden", venues: "participants" }), [
    "Home",
    "Schedule",
    "Register",
  ]);
  assert.deepEqual(t("staff", { timeline: "staff", medals: "participants", venues: "hidden" }), [
    "Home",
    "Schedule",
    "Medals",
    "Dashboard",
  ]);
  assert.deepEqual(labels(buildTabs({ ready: false, role: "guest", visibility: all("public") })), [
    "Home",
    "Dashboard",
  ]);
});

test("side menu follows the same rules; guests get no Dashboard or My pass", () => {
  const m = (role: ViewerRole, visibility: Visibility) =>
    labels(buildMainMenu({ ready: true, role, visibility }));
  assert.deepEqual(m("guest", all("hidden")), ["Home", "Register"]);
  assert.deepEqual(m("participant", all("hidden")), ["Home", "Dashboard", "Register", "My pass"]);
  assert.deepEqual(m("admin", all("hidden")), [
    "Home",
    "Schedule",
    "Medals",
    "Venues",
    "Dashboard",
    "Register",
    "My pass",
  ]);
});

test("staff menu: admin sees Admin, a POC sees POC approvals only, others see nothing", () => {
  assert.deepEqual(labels(buildStaffMenu("admin")), [
    "Check-in",
    "Schedule",
    "Venues",
    "Payments",
    "POC approvals",
    "Admin",
    "Settings",
  ]);
  assert.deepEqual(labels(buildStaffMenu("staff")), ["Check-in", "POC approvals"]);
  assert.deepEqual(buildStaffMenu("participant"), []);
  assert.deepEqual(buildStaffMenu("guest"), []);
});

test("admin bar text per level; none when public", () => {
  assert.equal(adminBarText("hidden"), "Hidden. Only admins can see this page.");
  assert.match(adminBarText("staff") ?? "", /^Staff only/);
  assert.match(adminBarText("participants") ?? "", /^Participants only/);
  assert.equal(adminBarText("public"), null);
});

test("Appwrite read permissions per level", () => {
  assert.deepEqual(levelReadPermissions("hidden"), ['read("team:admins")']);
  const staff = levelReadPermissions("staff");
  assert.ok(staff.includes('read("team:admins")'));
  for (const slug of ["bodh-gaya", "guwahati", "raipur", "ranchi", "sambalpur"]) {
    assert.ok(staff.includes(`read("team:poc-${slug}")`), slug);
  }
  assert.deepEqual(levelReadPermissions("participants"), ['read("users")']);
  assert.deepEqual(levelReadPermissions("public"), ['read("any")']);
});

test("results: unpublished rows stay admin-only at every level; published rows follow the level", () => {
  for (const level of LEVELS)
    assert.deepEqual(resultPermissions(false, level), ['read("team:admins")'], level);
  assert.deepEqual(resultPermissions(true, "hidden"), ['read("team:admins")']);
  assert.deepEqual(resultPermissions(true, "public"), ['read("any")']);
  assert.deepEqual(resultPermissions(true, "participants"), ['read("users")']);
});
