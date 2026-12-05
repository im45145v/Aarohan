/**
 * Row-level permissions. These are what actually stop a POC from reading
 * another college's registrations; UI filtering is only a convenience.
 * Uses the web SDK's Permission/Role so it works in server code and Functions.
 *
 * Status and approvedBy are changed only by the approve-registration Function
 * (API key). POC teams have read, not update, on registration rows.
 */
import { Permission, Role } from "appwrite";
import { ADMINS_TEAM_ID, pocTeamId } from "../../data/colleges";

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

/** A result is public only once published. */
export function resultPermissions(published: boolean): string[] {
  const base = [Permission.read(Role.team(ADMINS_TEAM_ID))];
  return published ? [...base, Permission.read(Role.any())] : base;
}
