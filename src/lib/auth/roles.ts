/** Roles come from Appwrite team membership: team `admins`, and `poc-<college-slug>` per college. */
export interface Roles {
  isAdmin: boolean;
  pocSlugs: string[];
  /** POC or admin: sees the Staff menu. */
  isStaff: boolean;
}

export const NO_ROLES: Roles = { isAdmin: false, pocSlugs: [], isStaff: false };

export function rolesFromTeamIds(teamIds: string[]): Roles {
  const isAdmin = teamIds.includes("admins");
  const pocSlugs = teamIds.filter((t) => t.startsWith("poc-")).map((t) => t.slice(4));
  return { isAdmin, pocSlugs, isStaff: isAdmin || pocSlugs.length > 0 };
}

/**
 * Dev mock only: team IDs implied by a fake email. `admin@x` is an admin and
 * `poc-<slug>@x` a POC. A plus-alias works too (`name+poc-ranchi@x`).
 */
export function mockTeamIds(email: string): string[] {
  const local = email.split("@")[0] ?? "";
  const label = local.includes("+") ? local.slice(local.indexOf("+") + 1) : local;
  if (label.startsWith("admin")) return ["admins"];
  if (label.startsWith("poc-")) return [`poc-${label.slice(4)}`];
  return [];
}
