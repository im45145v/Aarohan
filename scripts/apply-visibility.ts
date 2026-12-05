/**
 * Seeds the page-visibility row (all hidden) if it is missing, then syncs the
 * read permissions of events, venues and results to the levels stored in it.
 * Safe to re-run: an existing row is never overwritten.
 *
 *   npm run appwrite:visibility
 *
 * Run after `npm run appwrite:setup`. Never runs in CI or the build.
 */
import { TablesDB } from "node-appwrite";
import { DATABASE_ID, SETTINGS_VISIBILITY_ROW_ID, TABLES } from "../src/lib/appwrite/ids";
import { ensureVisibilityRow, syncVisibilityPermissions } from "../src/lib/appwrite/visibility-sync";
import { parseVisibility } from "../src/lib/visibility";
import { adminClient, assertNotCi } from "./lib/env";

assertNotCi("apply-visibility");

async function main() {
  const db = new TablesDB(adminClient());
  console.log(
    `${(await ensureVisibilityRow(db)) === "created" ? "+" : "="} settings/${SETTINGS_VISIBILITY_ROW_ID}`,
  );
  const row = await db.getRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.settings,
    rowId: SETTINGS_VISIBILITY_ROW_ID,
  });
  const v = parseVisibility(row as unknown as Record<string, unknown>);
  console.log(`levels: schedule=${v.timeline} medals=${v.medals} venues=${v.venues}`);
  const report = await syncVisibilityPermissions(db, v);
  console.log(`events: ${report.events}`);
  console.log(`venues: ${report.venues}`);
  console.log(`results rows updated: ${report.resultsRowsUpdated}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
