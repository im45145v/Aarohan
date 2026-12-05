/**
 * Results management utilities for the admin interface.
 */
import type { ResultRow, MedalKind } from "./types";

export interface EventResultDraft {
  eventId: string;
  gold: string | null;
  silver: string | null;
  bronze: string | null;
}

export interface ValidationError {
  eventId: string;
  message: string;
}

/**
 * Validates that each college appears at most once per event.
 */
export function validateEventResults(drafts: EventResultDraft[]): ValidationError[] {
  const errors: ValidationError[] = [];
  
  for (const draft of drafts) {
    const colleges = [draft.gold, draft.silver, draft.bronze].filter((c): c is string => c !== null);
    const uniqueColleges = new Set(colleges);
    
    if (colleges.length !== uniqueColleges.size) {
      errors.push({
        eventId: draft.eventId,
        message: "Each college can only win one medal per event",
      });
    }
  }
  
  return errors;
}

/**
 * Converts draft results to result rows for saving to Appwrite.
 */
export function draftToResultRows(draft: EventResultDraft, published: boolean): Array<{
  eventId: string;
  collegeId: string;
  medal: MedalKind;
  published: boolean;
}> {
  const rows: Array<{
    eventId: string;
    collegeId: string;
    medal: MedalKind;
    published: boolean;
  }> = [];
  
  if (draft.gold) {
    rows.push({ eventId: draft.eventId, collegeId: draft.gold, medal: "gold", published });
  }
  if (draft.silver) {
    rows.push({ eventId: draft.eventId, collegeId: draft.silver, medal: "silver", published });
  }
  if (draft.bronze) {
    rows.push({ eventId: draft.eventId, collegeId: draft.bronze, medal: "bronze", published });
  }
  
  return rows;
}

/**
 * Groups existing results by event for editing.
 */
export function groupResultsByEvent(results: ResultRow[]): Map<string, EventResultDraft> {
  const byEvent = new Map<string, EventResultDraft>();
  
  for (const result of results) {
    if (!byEvent.has(result.eventId)) {
      byEvent.set(result.eventId, {
        eventId: result.eventId,
        gold: null,
        silver: null,
        bronze: null,
      });
    }
    
    const draft = byEvent.get(result.eventId)!;
    if (result.medal === "gold") draft.gold = result.collegeId;
    if (result.medal === "silver") draft.silver = result.collegeId;
    if (result.medal === "bronze") draft.bronze = result.collegeId;
  }
  
  return byEvent;
}
