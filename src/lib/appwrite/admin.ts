"use client";

/**
 * Admin-side data access (requires admin session and permissions).
 */
import { Query, ID } from "appwrite";
import { getAppwrite } from "./client";
import { DATABASE_ID, TABLES } from "./ids";
import type { ResultRow, MedalKind } from "./types";

/**
 * Fetches all results (published and unpublished) for the admin interface.
 * Requires admin session.
 */
export async function fetchAllResults(): Promise<ResultRow[]> {
  const aw = getAppwrite();
  if (!aw) return [];
  
  try {
    const res = await aw.tables.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.results,
      queries: [Query.limit(500)],
    });
    return res.rows as unknown as ResultRow[];
  } catch {
    return [];
  }
}

/**
 * Creates or updates results for an event. Deletes existing results for the event first.
 */
export async function saveEventResults(
  eventId: string,
  results: Array<{ collegeId: string; medal: MedalKind; published: boolean }>,
): Promise<{ success: boolean; error?: string }> {
  const aw = getAppwrite();
  if (!aw) return { success: false, error: "Appwrite not configured" };
  
  try {
    const existing = await aw.tables.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.results,
      queries: [Query.equal("eventId", eventId), Query.limit(100)],
    });
    
    for (const row of existing.rows) {
      await aw.tables.deleteRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.results,
        rowId: row.$id,
      });
    }
    
    for (const result of results) {
      await aw.tables.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.results,
        rowId: ID.unique(),
        data: {
          eventId: eventId,
          collegeId: result.collegeId,
          medal: result.medal,
          published: result.published,
        },
      });
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

/**
 * Publishes all draft results (sets published: true for all results).
 */
export async function publishAllResults(): Promise<{ success: boolean; error?: string }> {
  const aw = getAppwrite();
  if (!aw) return { success: false, error: "Appwrite not configured" };
  
  try {
    const all = await fetchAllResults();
    
    for (const result of all) {
      if (!result.published) {
        await aw.tables.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.results,
          rowId: result.$id,
          data: { published: true },
        });
      }
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

/**
 * Publishes results for a specific event.
 */
export async function publishEventResults(eventId: string): Promise<{ success: boolean; error?: string }> {
  const aw = getAppwrite();
  if (!aw) return { success: false, error: "Appwrite not configured" };
  
  try {
    const existing = await aw.tables.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.results,
      queries: [Query.equal("eventId", eventId), Query.limit(100)],
    });
    
    for (const row of existing.rows) {
      const resultRow = row as unknown as ResultRow;
      if (!resultRow.published) {
        await aw.tables.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.results,
          rowId: row.$id,
          data: { published: true },
        });
      }
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

/**
 * Deletes all results for an event.
 */
export async function deleteEventResults(eventId: string): Promise<{ success: boolean; error?: string }> {
  const aw = getAppwrite();
  if (!aw) return { success: false, error: "Appwrite not configured" };
  
  try {
    const existing = await aw.tables.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.results,
      queries: [Query.equal("eventId", eventId), Query.limit(100)],
    });
    
    for (const row of existing.rows) {
      await aw.tables.deleteRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.results,
        rowId: row.$id,
      });
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}
