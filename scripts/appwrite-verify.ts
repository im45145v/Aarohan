/**
 * Read-only check of what appwrite-setup and seed-placeholders created.
 *   npm run appwrite:verify
 * Prints IDs and structure only, never user emails beyond the placeholder domain.
 */
import { Query, Storage, TablesDB, Teams, Users } from "node-appwrite";
import { COLLEGES, ADMINS_TEAM_ID, pocTeamId } from "../src/data/colleges";
import { BUCKETS, DATABASE_ID, SETTINGS_PAYMENT_ROW_ID, TABLES } from "../src/lib/appwrite/ids";
import { adminClient, assertNotCi } from "./lib/env";

assertNotCi("appwrite-verify");

const client = adminClient();
const db = new TablesDB(client);
const teams = new Teams(client);
const users = new Users(client);
const storage = new Storage(client);

async function main() {
  const { tables } = await db.listTables({ databaseId: DATABASE_ID });
  for (const t of tables) {
    const { columns } = await db.listColumns({ databaseId: DATABASE_ID, tableId: t.$id });
    const { indexes } = await db.listIndexes({ databaseId: DATABASE_ID, tableId: t.$id });
    const { total } = await db.listRows({
      databaseId: DATABASE_ID,
      tableId: t.$id,
      queries: [Query.limit(1)],
    });
    console.log(
      `table ${t.$id} rowSecurity=${t.rowSecurity} rows=${total} perms=${JSON.stringify(t.$permissions)}`,
    );
    console.log(
      `  columns: ${columns.map((c) => `${c.key}:${c.type}${c.status === "available" ? "" : `(${c.status})`}`).join(", ")}`,
    );
    console.log(
      `  indexes: ${indexes.map((i) => `${i.key}[${i.type}](${i.columns.join("+")})${i.status === "available" ? "" : `{${i.status}}`}`).join(", ")}`,
    );
  }
  for (const id of [ADMINS_TEAM_ID, ...COLLEGES.map((c) => pocTeamId(c.slug))]) {
    const team = await teams.get({ teamId: id });
    const { memberships } = await teams.listMemberships({ teamId: id });
    console.log(
      `team ${id} "${team.name}" members=${memberships.map((m) => `${m.userName}<${m.userEmail}>[${m.roles.join(",")}]`).join("; ")}`,
    );
  }
  const bucket = await storage.getBucket({ bucketId: BUCKETS.collegeLogos });
  console.log(
    `bucket ${bucket.$id} max=${bucket.maximumFileSize} ext=${bucket.allowedFileExtensions.join(",")} perms=${JSON.stringify(bucket.$permissions)}`,
  );
  const { users: list } = await users.list({ queries: [Query.startsWith("$id", "placeholder-")] });
  console.log(`placeholder users: ${list.map((u) => `${u.$id} "${u.name}" <${u.email}>`).join("; ")}`);
  const s = await db.getRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.settings,
    rowId: SETTINGS_PAYMENT_ROW_ID,
  });
  const { activeMode, upiId, payeeName, amount, razorpayEnabled, sbiEpayEnabled } = s as Record<
    string,
    unknown
  >;
  console.log(
    `settings/payment ${JSON.stringify({ activeMode, upiId, payeeName, amount, razorpayEnabled, sbiEpayEnabled })}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
