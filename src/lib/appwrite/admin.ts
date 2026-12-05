"use client";

/**
 * Admin write operations for events, venues, and results. These operations
 * require the user to be a member of the admins team. The tables are set up
 * with admin-only write permissions, so unauthorized attempts will fail.
 */
import { Query, ID } from "appwrite";
import { getAppwrite } from "./client";
import { DATABASE_ID, TABLES } from "./ids";
import type { EventRow, EventStatus, VenueRow, ResultRow, MedalKind } from "./types";

// ============================================================================
// Events Management
// ============================================================================

export interface EventFormData {
  sport: string;
  day: number;
  start: string;
  venueId?: string;
  title?: string;
  status: EventStatus;
  homeCollegeId?: string;
  awayCollegeId?: string;
  homeScore?: number | null;
  awayScore?: number | null;
  round?: string;
  progress?: string;
}

/** Create a new event (match). */
export async function createEvent(data: EventFormData): Promise<EventRow> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const row = await aw.tables.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.events,
    rowId: ID.unique(),
    data: {
      sport: data.sport,
      day: data.day,
      start: data.start,
      venueId: data.venueId || null,
      title: data.title || null,
      status: data.status,
      homeCollegeId: data.homeCollegeId || null,
      awayCollegeId: data.awayCollegeId || null,
      homeScore: data.homeScore ?? null,
      awayScore: data.awayScore ?? null,
      round: data.round || null,
      progress: data.progress || null,
    },
  });

  return row as unknown as EventRow;
}

/** Update an existing event. */
export async function updateEvent(eventId: string, data: Partial<EventFormData>): Promise<EventRow> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const updateData: Record<string, unknown> = {};
  if (data.sport !== undefined) updateData.sport = data.sport;
  if (data.day !== undefined) updateData.day = data.day;
  if (data.start !== undefined) updateData.start = data.start;
  if (data.venueId !== undefined) updateData.venueId = data.venueId || null;
  if (data.title !== undefined) updateData.title = data.title || null;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.homeCollegeId !== undefined) updateData.homeCollegeId = data.homeCollegeId || null;
  if (data.awayCollegeId !== undefined) updateData.awayCollegeId = data.awayCollegeId || null;
  if (data.homeScore !== undefined) updateData.homeScore = data.homeScore ?? null;
  if (data.awayScore !== undefined) updateData.awayScore = data.awayScore ?? null;
  if (data.round !== undefined) updateData.round = data.round || null;
  if (data.progress !== undefined) updateData.progress = data.progress || null;

  const row = await aw.tables.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.events,
    rowId: eventId,
    data: updateData,
  });

  return row as unknown as EventRow;
}

/** Delete an event. */
export async function deleteEvent(eventId: string): Promise<void> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  await aw.tables.deleteRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.events,
    rowId: eventId,
  });
}

/** Quick update for live scores only (optimized for mobile). */
export async function updateLiveScore(
  eventId: string,
  homeScore: number,
  awayScore: number,
  progress?: string,
): Promise<EventRow> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const row = await aw.tables.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.events,
    rowId: eventId,
    data: {
      homeScore,
      awayScore,
      status: "live",
      ...(progress ? { progress } : {}),
    },
  });

  return row as unknown as EventRow;
}

// ============================================================================
// Venues Management
// ============================================================================

export interface VenueFormData {
  name: string;
  category: string;
  sport?: string;
  slug: string;
  mapX?: number | null;
  mapY?: number | null;
  mapsUrl?: string;
}

/** Create a new venue. */
export async function createVenue(data: VenueFormData): Promise<VenueRow> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const row = await aw.tables.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.venues,
    rowId: ID.unique(),
    data: {
      name: data.name,
      category: data.category,
      sport: data.sport || null,
      slug: data.slug,
      mapX: data.mapX ?? null,
      mapY: data.mapY ?? null,
      mapsUrl: data.mapsUrl || null,
    },
  });

  return row as unknown as VenueRow;
}

/** Update an existing venue. */
export async function updateVenue(venueId: string, data: Partial<VenueFormData>): Promise<VenueRow> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.sport !== undefined) updateData.sport = data.sport || null;
  if (data.slug !== undefined) updateData.slug = data.slug;
  if (data.mapX !== undefined) updateData.mapX = data.mapX ?? null;
  if (data.mapY !== undefined) updateData.mapY = data.mapY ?? null;
  if (data.mapsUrl !== undefined) updateData.mapsUrl = data.mapsUrl || null;

  const row = await aw.tables.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.venues,
    rowId: venueId,
    data: updateData,
  });

  return row as unknown as VenueRow;
}

/** Delete a venue. */
export async function deleteVenue(venueId: string): Promise<void> {
  const aw = getAppwrite();
  if (!aw) throw new Error("Appwrite not configured");

  await aw.tables.deleteRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.venues,
    rowId: venueId,
  });
}

// ============================================================================
// Results Management
// ============================================================================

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
