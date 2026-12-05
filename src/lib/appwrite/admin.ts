"use client";

/**
 * Admin write operations for events and venues. These operations require
 * the user to be a member of the admins team. The tables are set up with
 * admin-only write permissions, so unauthorized attempts will fail.
 */
import { ID } from "appwrite";
import { getAppwrite } from "./client";
import { DATABASE_ID, TABLES } from "./ids";
import type { EventRow, EventStatus, VenueRow } from "./types";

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

export interface VenueFormData {
  name: string;
  category: string;
  sport?: string;
  slug: string;
  mapX?: number | null;
  mapY?: number | null;
  mapsUrl?: string;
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
