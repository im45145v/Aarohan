/**
 * Mark a participant as checked in (admin/POC only).
 * POST { registrationId: string }
 * Returns: { success: true, checkedInAt: string } | { success: false, error: string }
 */
import { Client, TablesDB } from "node-appwrite";
import type { FnContext } from "../../_shared/types";
import { fnEnv } from "../../_shared/types";
import { DATABASE_ID, TABLES } from "../../../src/lib/appwrite/ids";

async function main(ctx: FnContext) {
  const { req, res, log, error: logError } = ctx;

  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed" }, 405);
  }

  let body: { registrationId?: string };
  try {
    body = typeof req.bodyJson === "object" && req.bodyJson !== null ? (req.bodyJson as typeof body) : {};
  } catch {
    return res.json({ error: "Invalid JSON" }, 400);
  }

  const { registrationId } = body;
  if (!registrationId || typeof registrationId !== "string") {
    return res.json({ success: false, error: "Missing registrationId" }, 400);
  }

  const client = new Client()
    .setEndpoint(fnEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
    .setProject(fnEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
    .setKey(fnEnv("APPWRITE_API_KEY"));

  const db = new TablesDB(client);

  // Verify the JWT from the request to check if the caller is admin or POC
  const jwt = req.headers["x-appwrite-jwt"] || "";
  if (!jwt) {
    return res.json({ success: false, error: "Authentication required" }, 401);
  }

  // Create a client with the user's JWT to check their teams
  const userClient = new Client()
    .setEndpoint(fnEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT"))
    .setProject(fnEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID"))
    .setJWT(jwt);

  try {
    const account = await new (await import("node-appwrite")).Account(userClient).get();
    const teamsList = await new (await import("node-appwrite")).Teams(userClient).list();
    const teamIds = teamsList.teams.map((t) => t.$id);

    const isAdmin = teamIds.includes("admins");
    const isPOC = teamIds.some((id) => id.startsWith("poc-"));

    if (!isAdmin && !isPOC) {
      return res.json({ success: false, error: "Staff access required" }, 403);
    }

    // Fetch the registration to verify it exists
    const registration = await db.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
    });

    if (registration.status !== "approved") {
      return res.json({ success: false, error: "Registration not approved" }, 400);
    }

    // Check if already checked in
    if (registration.checkedIn) {
      return res.json({
        success: true,
        alreadyCheckedIn: true,
        checkedInAt: registration.checkedInAt,
        message: "Already checked in",
      });
    }

    // Mark as checked in
    const now = new Date().toISOString();
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.registrations,
      rowId: registrationId,
      data: {
        checkedIn: true,
        checkedInAt: now,
        checkedInBy: account.$id,
      },
    });

    log(`Check-in: ${registrationId} by ${account.email}`);

    return res.json({
      success: true,
      checkedInAt: now,
      checkedInBy: account.email,
    });
  } catch (err) {
    logError(err);
    return res.json({ success: false, error: "Failed to mark check-in" }, 500);
  }
}

export default main;
