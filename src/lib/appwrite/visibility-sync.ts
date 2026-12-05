/**
 * Writes page-visibility levels into Appwrite. Used by the set-visibility
 * Function and by `npm run appwrite:visibility`. Server only (node-appwrite).
 *
 * - events  read = Schedule level; venues read = Venues level (collection
 *   level, row security off, so the collection permission is the one gate)
 * - results collection read stays admins only with row security on; each row
 *   gets read for the Medals level once published (resultPermissions), so
 *   the published flag and the page level both apply
 * - the settings `visibility` row is readable by anyone (it holds no data)
 */
import { Permission, Query, Role, type TablesDB } from "node-appwrite";
import { ADMINS_TEAM_ID } from "../../data/colleges";
import type { Visibility } from "../visibility";
import { DATABASE_ID, SETTINGS_VISIBILITY_ROW_ID, TABLES } from "./ids";
import { levelReadPermissions, resultPermissions } from "./permissions";

const admins = Role.team(ADMINS_TEAM_ID);
const adminWrite = [Permission.create(admins), Permission.update(admins), Permission.delete(admins)];

/** Row permissions for the visibility settings row: everyone reads, admins change. */
export const VISIBILITY_ROW_PERMISSIONS = [Permission.read(Role.any()), Permission.update(admins)];

const sorted = (a: readonly string[]) => [...a].sort().join("|");

async function setTablePermissions(
  db: TablesDB,
  tableId: string,
  permissions: string[],
  rowSecurity: boolean,
) {
  const t = await db.getTable({ databaseId: DATABASE_ID, tableId });
  if (sorted(t.$permissions) === sorted(permissions) && t.rowSecurity === rowSecurity) return false;
  await db.updateTable({ databaseId: DATABASE_ID, tableId, name: t.name, permissions, rowSecurity });
  return true;
}

export interface SyncReport {
  events: string;
  venues: string;
  resultsRowsUpdated: number;
}

export async function syncVisibilityPermissions(db: TablesDB, v: Visibility): Promise<SyncReport> {
  const events = await setTablePermissions(
    db,
    TABLES.events,
    [...levelReadPermissions(v.timeline), ...adminWrite],
    false,
  );
  const venues = await setTablePermissions(
    db,
    TABLES.venues,
    [...levelReadPermissions(v.venues), ...adminWrite],
    false,
  );
  await setTablePermissions(db, TABLES.results, [Permission.read(admins), ...adminWrite], true);

  let resultsRowsUpdated = 0;
  let cursor: string | undefined;
  for (;;) {
    const page = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.results,
      queries: [Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
    });
    for (const row of page.rows) {
      const desired = resultPermissions(row.published === true, v.medals);
      if (sorted(row.$permissions) !== sorted(desired)) {
        await db.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.results,
          rowId: row.$id,
          permissions: desired,
        });
        resultsRowsUpdated += 1;
      }
    }
    if (page.rows.length < 100) break;
    cursor = page.rows[page.rows.length - 1].$id;
  }
  return {
    events: `${events ? "updated" : "unchanged"} (${v.timeline})`,
    venues: `${venues ? "updated" : "unchanged"} (${v.venues})`,
    resultsRowsUpdated,
  };
}

/** Creates the visibility row (all hidden) if it is missing. Never overwrites an existing row. */
export async function ensureVisibilityRow(db: TablesDB): Promise<"created" | "exists"> {
  try {
    await db.getRow({ databaseId: DATABASE_ID, tableId: TABLES.settings, rowId: SETTINGS_VISIBILITY_ROW_ID });
    return "exists";
  } catch (err) {
    if ((err as { code?: number }).code !== 404) throw err;
  }
  await db.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.settings,
    rowId: SETTINGS_VISIBILITY_ROW_ID,
    data: { venues: "hidden", timeline: "hidden", medals: "hidden" },
    permissions: VISIBILITY_ROW_PERMISSIONS,
  });
  return "created";
}

/** Writes the three levels to the visibility row (creating it if needed) and fixes its permissions. */
export async function saveVisibilityRow(db: TablesDB, v: Visibility) {
  await ensureVisibilityRow(db);
  await db.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.settings,
    rowId: SETTINGS_VISIBILITY_ROW_ID,
    data: { venues: v.venues, timeline: v.timeline, medals: v.medals },
    permissions: VISIBILITY_ROW_PERMISSIONS,
  });
}
