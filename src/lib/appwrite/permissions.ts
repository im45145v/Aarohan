/**
 * Row-level permissions. These are what actually stop a POC from reading
 * another college's registrations; UI filtering is only a convenience.
 * Uses the web SDK's Permission/Role so it works in server code and Functions.
 *
 * Status and approvedBy are changed only by the approve-registration Function
 * (API key). POC teams have read, not update, on registration rows.
 */
import { Permission, Role } from "appwrite";
import { ADMINS_TEAM_ID, COLLEGES, pocTeamId } from "../../data/colleges";
import type { VisibilityLevel } from "../visibility";

/** A registration: the participant and their college's POC team can read it. */
export function registrationPermissions(userId: string, collegeSlug: string): string[] {
  const poc = Role.team(pocTeamId(collegeSlug));
  return [
    Permission.read(Role.user(userId)),
    Permission.read(poc),
    Permission.read(Role.team(ADMINS_TEAM_ID)),
    Permission.update(Role.team(ADMINS_TEAM_ID)),
  ];
}

/** A payment: the participant and their POC team read it; only Functions/admins change it. */
export function paymentPermissions(userId: string, collegeSlug: string): string[] {
  return [
    Permission.read(Role.user(userId)),
    Permission.read(Role.team(pocTeamId(collegeSlug))),
    Permission.read(Role.team(ADMINS_TEAM_ID)),
  ];
}

/**
 * Read roles for a visibility level, as Appwrite permission strings:
 * hidden -> team:admins; staff -> team:admins + every poc-* team;
 * participants -> users; public -> any.
 */
export function levelReadPermissions(level: VisibilityLevel): string[] {
  const admins = Permission.read(Role.team(ADMINS_TEAM_ID));
  switch (level) {
    case "hidden":
      return [admins];
    case "staff":
      return [admins, ...COLLEGES.map((c) => Permission.read(Role.team(pocTeamId(c.slug))))];
    case "participants":
      return [Permission.read(Role.users())];
    case "public":
      return [Permission.read(Role.any())];
  }
}

/**
 * A result row. Unpublished rows are admin-only whatever the page level.
 * Published rows are readable by the roles the Medals page level allows, so
 * the published flag and the page level both apply.
 */
export function resultPermissions(published: boolean, level: VisibilityLevel): string[] {
  const admins = [Permission.read(Role.team(ADMINS_TEAM_ID))];
  return published && level !== "hidden" ? levelReadPermissions(level) : admins;
}
