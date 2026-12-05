/**
 * Idempotent Appwrite setup for Aarohan 3.0.
 *
 *   npm run appwrite:setup
 *
 * Creates whatever is missing and updates what already exists:
 * the `aarohan` database, every table in scripts/lib/schema.ts with its
 * columns and indexes, the `admins` team, one `poc-<slug>` team per college,
 * and the `college-logos` bucket. Safe to re-run. Never deletes a table or a
 * column (except columns listed in RETIRED_COLUMNS while their table is empty); an index whose definition changed is dropped and recreated.
 *
 * Needs NEXT_PUBLIC_APPWRITE_ENDPOINT, NEXT_PUBLIC_APPWRITE_PROJECT_ID and
 * APPWRITE_API_KEY in .env.local. Refuses to run in CI or Netlify builds.
 * Requires Appwrite 1.9+ (varchar columns). On 1.8, swap the varchar calls
 * for createStringColumn/updateStringColumn.
 */
import { Permission, Query, Role, Storage, TablesDB, TablesDBIndexType, Teams } from "node-appwrite";
import { COLLEGES, ADMINS_TEAM_ID, pocTeamId } from "../src/data/colleges";
import { BUCKETS, DATABASE_ID, TABLES } from "../src/lib/appwrite/ids";
import { registrationPermissions } from "../src/lib/appwrite/permissions";
import { RETIRED_COLUMNS, SCHEMA, type ColumnDef, type IndexDef, type TableDef } from "./lib/schema";
import { adminClient, assertNotCi, isConflict, isNotFound, sleep } from "./lib/env";

assertNotCi("appwrite-setup");

const client = adminClient();
const db = new TablesDB(client);
const teams = new Teams(client);
const storage = new Storage(client);

async function ensureDatabase() {
  try {
    await db.get({ databaseId: DATABASE_ID });
    console.log(`= database ${DATABASE_ID}`);
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await db.create({ databaseId: DATABASE_ID, name: "Aarohan 3.0" });
    console.log(`+ database ${DATABASE_ID}`);
  }
}

async function ensureTable(t: TableDef) {
  try {
    await db.getTable({ databaseId: DATABASE_ID, tableId: t.id });
    await db.updateTable({
      databaseId: DATABASE_ID,
      tableId: t.id,
      name: t.name,
      // Visibility-managed tables keep whatever read permissions page visibility set.
      ...(t.visibilityManaged ? {} : { permissions: t.permissions }),
      rowSecurity: t.rowSecurity,
    });
    console.log(`~ table ${t.id}${t.visibilityManaged ? " (permissions left to page visibility)" : ""}`);
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await db.createTable({
      databaseId: DATABASE_ID,
      tableId: t.id,
      name: t.name,
      permissions: t.permissions,
      rowSecurity: t.rowSecurity,
    });
    console.log(`+ table ${t.id}`);
  }
}

async function createColumn(tableId: string, c: ColumnDef) {
  const base = { databaseId: DATABASE_ID, tableId, key: c.key, required: c.required ?? false };
  const def = <T>(v: T | undefined) => (c.required ? undefined : v);
  switch (c.type) {
    case "varchar":
      return db.createVarcharColumn({ ...base, size: c.size, xdefault: def(c.default), array: c.array });
    case "enum":
      return db.createEnumColumn({
        ...base,
        elements: [...c.elements],
        xdefault: def(c.default),
        array: c.array,
      });
    case "integer":
      return db.createIntegerColumn({ ...base, min: c.min, max: c.max, xdefault: def(c.default) });
    case "float":
      return db.createFloatColumn({ ...base, min: c.min, max: c.max, xdefault: def(c.default) });
    case "boolean":
      return db.createBooleanColumn({ ...base, xdefault: def(c.default) });
    case "datetime":
      return db.createDatetimeColumn(base);
  }
}

async function updateColumn(tableId: string, c: ColumnDef) {
  const base = { databaseId: DATABASE_ID, tableId, key: c.key, required: c.required ?? false };
  const def = <T>(v: T | undefined) => (c.required ? null : (v ?? null));
  switch (c.type) {
    case "varchar":
      return db.updateVarcharColumn({ ...base, size: c.size, xdefault: def(c.default) });
    case "enum":
      return db.updateEnumColumn({ ...base, elements: [...c.elements], xdefault: def(c.default) });
    case "integer":
      return db.updateIntegerColumn({ ...base, min: c.min, max: c.max, xdefault: def(c.default) });
    case "float":
      return db.updateFloatColumn({ ...base, min: c.min, max: c.max, xdefault: def(c.default) });
    case "boolean":
      return db.updateBooleanColumn({ ...base, xdefault: def(c.default) });
    case "datetime":
      return db.updateDatetimeColumn({ ...base, xdefault: null });
  }
}

async function ensureColumns(t: TableDef) {
  const existing = await db.listColumns({ databaseId: DATABASE_ID, tableId: t.id });
  const keys = new Set(existing.columns.map((c) => c.key));
  for (const c of t.columns) {
    if (keys.has(c.key)) {
      try {
        await updateColumn(t.id, c);
        console.log(`  ~ ${t.id}.${c.key}`);
      } catch (err) {
        // Some changes (type, array) cannot be applied in place. Report, don't destroy data.
        console.warn(`  ! ${t.id}.${c.key} not updated: ${(err as Error).message}`);
      }
    } else {
      await createColumn(t.id, c);
      console.log(`  + ${t.id}.${c.key}`);
    }
  }
  const declared = new Set(t.columns.map((c) => c.key));
  const retired = new Set(RETIRED_COLUMNS[t.id] ?? []);
  for (const c of existing.columns) {
    if (declared.has(c.key)) continue;
    if (!retired.has(c.key)) {
      console.warn(`  ? ${t.id}.${c.key} exists in Appwrite but not in schema (left alone)`);
      continue;
    }
    // A retired column is removed only while the table is empty.
    const { total } = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: t.id,
      queries: [Query.limit(1)],
    });
    if (total > 0) {
      console.warn(`  ! ${t.id}.${c.key} is retired but the table has rows (left alone)`);
      continue;
    }
    await db.deleteColumn({ databaseId: DATABASE_ID, tableId: t.id, key: c.key });
    console.log(`  - ${t.id}.${c.key} (retired, table empty)`);
  }
}

async function waitForColumns(tableId: string) {
  for (let i = 0; i < 60; i++) {
    const { columns } = await db.listColumns({ databaseId: DATABASE_ID, tableId });
    const pending = columns.filter((c) => c.status !== "available");
    if (pending.length === 0) return;
    const failed = pending.filter((c) => c.status === "failed");
    if (failed.length) throw new Error(`${tableId}: columns failed: ${failed.map((c) => c.key).join(", ")}`);
    await sleep(1000);
  }
  throw new Error(`${tableId}: timed out waiting for columns to become available`);
}

const INDEX_TYPE: Record<IndexDef["type"], TablesDBIndexType> = {
  key: TablesDBIndexType.Key,
  unique: TablesDBIndexType.Unique,
  fulltext: TablesDBIndexType.Fulltext,
};

async function ensureIndexes(t: TableDef) {
  const { indexes } = await db.listIndexes({ databaseId: DATABASE_ID, tableId: t.id });
  for (const idx of t.indexes) {
    const current = indexes.find((i) => i.key === idx.key);
    const same =
      current &&
      current.type === idx.type &&
      current.columns.length === idx.columns.length &&
      current.columns.every((c, n) => c === idx.columns[n]);
    if (same) {
      console.log(`  = index ${t.id}.${idx.key}`);
      continue;
    }
    if (current) {
      await db.deleteIndex({ databaseId: DATABASE_ID, tableId: t.id, key: idx.key });
      console.log(`  - index ${t.id}.${idx.key} (definition changed)`);
      await sleep(1500);
    }
    await db.createIndex({
      databaseId: DATABASE_ID,
      tableId: t.id,
      key: idx.key,
      type: INDEX_TYPE[idx.type],
      columns: idx.columns,
    });
    console.log(`  + index ${t.id}.${idx.key}`);
  }
}

async function ensureTeam(teamId: string, name: string) {
  try {
    await teams.get({ teamId });
    console.log(`= team ${teamId}`);
  } catch (err) {
    if (!isNotFound(err)) throw err;
    try {
      await teams.create({ teamId, name });
      console.log(`+ team ${teamId}`);
    } catch (e) {
      if (!isConflict(e)) throw e;
    }
  }
}

async function ensureLogoBucket() {
  const cfg = {
    bucketId: BUCKETS.collegeLogos,
    name: "College logos",
    // Public read. Writes only via the set-college-logo Function (API key) or admins.
    permissions: [
      Permission.read(Role.any()),
      Permission.create(Role.team(ADMINS_TEAM_ID)),
      Permission.update(Role.team(ADMINS_TEAM_ID)),
      Permission.delete(Role.team(ADMINS_TEAM_ID)),
    ],
    fileSecurity: false,
    maximumFileSize: 2 * 1024 * 1024,
    // No SVG: it can carry scripts.
    allowedFileExtensions: ["png", "jpg", "jpeg", "webp"],
  };
  try {
    await storage.getBucket({ bucketId: cfg.bucketId });
    await storage.updateBucket(cfg);
    console.log(`~ bucket ${cfg.bucketId}`);
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await storage.createBucket(cfg);
    console.log(`+ bucket ${cfg.bucketId}`);
  }
}

/** Re-apply the current registration permission template on existing rows (POC read, not update). */
async function syncRegistrationPermissions() {
  let cursor: string | undefined;
  let updated = 0;
  let checked = 0;
  for (;;) {
    const queries = [Query.limit(100)];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const page = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      queries,
    });
    if (page.rows.length === 0) break;
    for (const row of page.rows) {
      checked += 1;
      const userId = String(row.userId ?? "");
      const collegeId = String(row.collegeId ?? "");
      if (!userId || !collegeId) {
        console.warn(`  ! registrations/${row.$id} missing userId or collegeId, skipped`);
        continue;
      }
      const desired = [...registrationPermissions(userId, collegeId)].sort();
      const current = [...(row.$permissions ?? [])].sort();
      if (JSON.stringify(desired) === JSON.stringify(current)) continue;
      await db.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.registrations,
        rowId: row.$id,
        permissions: desired,
      });
      updated += 1;
    }
    if (page.rows.length < 100) break;
    cursor = page.rows[page.rows.length - 1].$id;
  }
  console.log(`~ registration permissions checked=${checked} updated=${updated}`);
}

async function main() {
  await ensureDatabase();
  for (const t of SCHEMA) {
    await ensureTable(t);
    await ensureColumns(t);
    await waitForColumns(t.id);
    await ensureIndexes(t);
  }
  await ensureTeam(ADMINS_TEAM_ID, "Admins");
  for (const c of COLLEGES) await ensureTeam(pocTeamId(c.slug), `POC – ${c.name}`);
  await ensureLogoBucket();
  await syncRegistrationPermissions();
  console.log("Appwrite setup complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
