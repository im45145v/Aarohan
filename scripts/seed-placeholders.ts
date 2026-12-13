/**
 * Seeds placeholder data so the admin and POC panels have something to show
 * before real people sign up. Run after `npm run appwrite:setup`:
 *
 *   npm run appwrite:seed            # create what is missing
 *   npm run appwrite:seed -- --force # also overwrite settings/payment
 *
 * Everything seeded here is obviously fake and meant to be replaced from the
 * admin panel: invite the real POC/admin, then remove the placeholder member.
 * Seeds:
 * - one row per college in `colleges`
 * - "Central Admin (placeholder)" <COMMITTEE_EMAIL local+admin@domain> in team `admins`
 * - "POC – <IIM> (placeholder)" <COMMITTEE_EMAIL local+poc-<slug>@domain> in each `poc-<slug>` team
 *
 * The emails are plus-aliases of COMMITTEE_EMAIL so one inbox receives every
 * sign-in code. An existing user is never modified (so edited emails stay).
 * - settings/payment from SEED_UPI_ID and SEED_PAYEE_NAME (data, not app code)
 *
 * Placeholder users have no password and cannot sign in.
 */
import { TablesDB, Teams, Users } from "node-appwrite";
import { COLLEGES, ADMINS_TEAM_ID, pocTeamId } from "../src/data/colleges";
import { DATABASE_ID, SETTINGS_PAYMENT_ROW_ID, TABLES } from "../src/lib/appwrite/ids";
import { adminClient, assertNotCi, isConflict, isNotFound, requireEnv } from "./lib/env";

assertNotCi("seed-placeholders");

const force = process.argv.includes("--force");
const client = adminClient();
const db = new TablesDB(client);
const users = new Users(client);
const teams = new Teams(client);

/** Fee per person in INR, same for everyone. */
const FEE_INR = 942.82;

/** COMMITTEE_EMAIL with a plus-alias, e.g. name+poc-ranchi@domain. */
function aliasEmail(label: string): string {
  const [local, domain] = requireEnv("COMMITTEE_EMAIL").split("@");
  return `${local}+${label}@${domain}`;
}

async function ensureUser(userId: string, name: string, email: string) {
  try {
    await users.get({ userId });
    console.log(`= user ${userId}`);
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await users.create({ userId, name, email });
    console.log(`+ user ${userId} (${name})`);
  }
}

async function ensureMember(teamId: string, userId: string, roles: string[]) {
  try {
    await teams.createMembership({ teamId, userId, roles });
    console.log(`+ ${userId} -> ${teamId}`);
  } catch (err) {
    if (!isConflict(err)) throw err;
    console.log(`= ${userId} in ${teamId}`);
  }
}

async function main() {
  for (const c of COLLEGES) {
    const data = {
      name: c.name,
      shortName: c.shortName,
      slug: c.slug,
      pocTeamId: pocTeamId(c.slug),
      isHost: c.isHost,
    };
    // updateRow (not upsert) so a false isHost is written; upsert drops false.
    try {
      await db.getRow({ databaseId: DATABASE_ID, tableId: TABLES.colleges, rowId: c.slug });
      await db.updateRow({ databaseId: DATABASE_ID, tableId: TABLES.colleges, rowId: c.slug, data });
      console.log(`~ college ${c.slug}`);
    } catch (err) {
      if (!isNotFound(err)) throw err;
      await db.createRow({ databaseId: DATABASE_ID, tableId: TABLES.colleges, rowId: c.slug, data });
      console.log(`+ college ${c.slug}`);
    }
  }

  await ensureUser("placeholder-admin", "Central Admin (placeholder)", aliasEmail("admin"));
  await ensureMember(ADMINS_TEAM_ID, "placeholder-admin", ["owner"]);

  for (const c of COLLEGES) {
    const userId = `placeholder-poc-${c.slug}`;
    await ensureUser(userId, `POC – ${c.name} (placeholder)`, aliasEmail(`poc-${c.slug}`));
    await ensureMember(pocTeamId(c.slug), userId, ["poc"]);
  }

  const payment = {
    activeMode: "sbi_epay",
    upiId: requireEnv("SEED_UPI_ID"),
    payeeName: requireEnv("SEED_PAYEE_NAME"),
    amount: FEE_INR,
    razorpayEnabled: false,
    sbiEpayEnabled: true,
  };
  try {
    await db.getRow({ databaseId: DATABASE_ID, tableId: TABLES.settings, rowId: SETTINGS_PAYMENT_ROW_ID });
    if (force) {
      await db.upsertRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.settings,
        rowId: SETTINGS_PAYMENT_ROW_ID,
        data: payment,
      });
      console.log("~ settings/payment (forced)");
    } else {
      console.log("= settings/payment exists (pass --force to overwrite)");
    }
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await db.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.settings,
      rowId: SETTINGS_PAYMENT_ROW_ID,
      data: payment,
    });
    console.log("+ settings/payment");
  }
  console.log("Seed complete. Replace placeholders from the admin panel.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
