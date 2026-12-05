/**
 * set-college-logo
 *
 * The only path for a POC to change a college logo. Enforced server-side:
 * the caller (x-appwrite-user-id) must be a member of team `poc-<slug>` for
 * the college they are updating, or of `admins`. Then the file is stored in
 * the `college-logos` bucket (images only, 2 MB max) and colleges.logoFileId
 * is updated with the API key.
 */
import { ID, Query, Storage, TablesDB, Teams } from "node-appwrite";
import { ADMINS_TEAM_ID, pocTeamId } from "../../../src/data/colleges";
import { BUCKETS, DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";

const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIMES = ["image/png", "image/jpeg", "image/webp"];

export default async function main({ req, res, error }: FnContext) {
  const userId = req.headers["x-appwrite-user-id"];
  if (!userId) return res.json({ ok: false, error: "unauthenticated" }, 401);

  const body = req.bodyJson as { collegeSlug?: string; file?: string; mimeType?: string };
  const { collegeSlug, file, mimeType } = body;

  if (!collegeSlug || !file || !mimeType) {
    return res.json({ ok: false, error: "missing_fields" }, 400);
  }

  if (!ALLOWED_MIMES.includes(mimeType)) {
    return res.json({ ok: false, error: "invalid_mime_type" }, 400);
  }

  const client = functionClient(req.headers["x-appwrite-key"]);
  const teams = new Teams(client);
  const storage = new Storage(client);
  const db = new TablesDB(client);

  try {
    const pocTeam = pocTeamId(collegeSlug);
    let authorized = false;

    try {
      const pocMemberships = await teams.listMemberships({ teamId: pocTeam });
      authorized = pocMemberships.memberships.some((m) => m.userId === userId);
    } catch (e) {
      error(`Failed to check POC team ${pocTeam}: ${e}`);
    }

    if (!authorized) {
      try {
        const adminMemberships = await teams.listMemberships({ teamId: ADMINS_TEAM_ID });
        authorized = adminMemberships.memberships.some((m) => m.userId === userId);
      } catch (e) {
        error(`Failed to check admins team: ${e}`);
      }
    }

    if (!authorized) {
      return res.json({ ok: false, error: "forbidden" }, 403);
    }

    const fileBuffer = Buffer.from(file, "base64");

    if (fileBuffer.length > MAX_SIZE) {
      return res.json({ ok: false, error: "file_too_large" }, 400);
    }

    const uploadedFile = await storage.createFile({
      bucketId: BUCKETS.collegeLogos,
      fileId: ID.unique(),
      file: fileBuffer as unknown as File,
      permissions: [],
    });

    const colleges = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.colleges,
      queries: [Query.equal("slug", collegeSlug), Query.limit(1)],
    });

    if (colleges.rows.length === 0) {
      return res.json({ ok: false, error: "college_not_found" }, 404);
    }

    const college = colleges.rows[0];
    const oldLogoFileId = college.logoFileId;

    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.colleges,
      rowId: college.$id,
      data: { logoFileId: uploadedFile.$id },
    });

    if (oldLogoFileId) {
      try {
        await storage.deleteFile({
          bucketId: BUCKETS.collegeLogos,
          fileId: oldLogoFileId,
        });
      } catch (e) {
        error(`Failed to delete old logo ${oldLogoFileId}: ${e}`);
      }
    }

    return res.json({ ok: true, fileId: uploadedFile.$id });
  } catch (e) {
    error(e);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
