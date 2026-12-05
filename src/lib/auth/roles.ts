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
