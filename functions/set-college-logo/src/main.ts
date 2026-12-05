/**
 * set-college-logo (STUB)
 *
 * The only path for a POC to change a college logo. Enforced server-side:
 * the caller (x-appwrite-user-id) must be a member of team `poc-<slug>` for
 * the college they are updating, or of `admins`. Then the file is stored in
 * the `college-logos` bucket (images only, 2 MB max) and colleges.logoFileId
 * is updated with the API key.
 */
import type { FnContext } from "../../_shared/types";

export default async function main({ res }: FnContext) {
  // TODO: const userId = req.headers["x-appwrite-user-id"]; 401 if missing.
  // TODO: const { collegeSlug, fileId } = req.bodyJson (file uploaded first by the client to a
  //       temporary location, or sent as base64; decide when wiring the POC panel).
  // TODO: Teams.listMemberships(pocTeamId(collegeSlug)) must include userId (or admins team) else 403.
  // TODO: validate mime/size (png, jpg, webp; <= 2 MB), write to college-logos, update colleges row.
  return res.json({ ok: false, error: "not_implemented" }, 501);
}
