"use client";

/**
 * Read-side data access for the screens (web SDK, browser). Public tables work
 * with no session. Signed-in reads (registration, payment, settings) rely on
 * Appwrite row permissions, so a user only ever gets their own rows.
 * Every fetcher returns [] / null when Appwrite is not configured.
 */
import { Query } from "appwrite";
import { publicConfig } from "@/config/env";
import * as fx from "@/lib/dev-fixtures";
import { getAppwrite } from "./client";
import { DATABASE_ID, SETTINGS_PAYMENT_ROW_ID, SETTINGS_VISIBILITY_ROW_ID, TABLES } from "./ids";
import { devVisibility } from "@/lib/visibility-dev";
import { DEFAULT_VISIBILITY, parseVisibility, type Visibility } from "@/lib/visibility";
import type {
  CollegeRow,
  EventRow,
  PaymentRow,
  PaymentSettings,
  RegistrationRow,
  ResultRow,
  VenueRow,
} from "./types";

const FIXTURES = publicConfig.dev.fixtures;

async function listRows<T>(table: string, queries: string[] = []): Promise<T[]> {
  const aw = getAppwrite();
  if (!aw) return [];
  const res = await aw.tables.listRows({ databaseId: DATABASE_ID, tableId: table, queries });
  return res.rows as unknown as T[];
}

export async function fetchEvents(): Promise<EventRow[]> {
  if (FIXTURES) return fx.FIXTURE_EVENTS;
  return listRows<EventRow>(TABLES.events, [Query.orderAsc("start"), Query.limit(500)]);
}

export async function fetchVenues(): Promise<VenueRow[]> {
  if (FIXTURES) return fx.FIXTURE_VENUES;
  return listRows<VenueRow>(TABLES.venues, [Query.orderAsc("name"), Query.limit(200)]);
}

export async function fetchColleges(): Promise<CollegeRow[]> {
  if (FIXTURES) return fx.FIXTURE_COLLEGES;
  return listRows<CollegeRow>(TABLES.colleges, [Query.limit(50)]);
}

/** Published results only. The table itself is not publicly listable; published rows carry read("any"). */
export async function fetchPublishedResults(): Promise<ResultRow[]> {
  if (FIXTURES) return fx.FIXTURE_RESULTS;
  return listRows<ResultRow>(TABLES.results, [Query.equal("published", true), Query.limit(500)]);
}

export async function fetchMyRegistration(userId: string): Promise<RegistrationRow | null> {
  // Dev fixtures only: start as pending@example.com to see the pending state.
  if (FIXTURES) {
    return publicConfig.dev.mockSignedInAs.startsWith("pending@")
      ? fx.FIXTURE_REGISTRATION_PENDING
      : fx.FIXTURE_REGISTRATION;
  }
  const rows = await listRows<RegistrationRow>(TABLES.registrations, [
    Query.equal("userId", userId),
    Query.limit(1),
  ]);
  return rows[0] ?? null;
}

export async function fetchMyPayment(registrationId: string): Promise<PaymentRow | null> {
  if (FIXTURES) return fx.FIXTURE_PAYMENT;
  const rows = await listRows<PaymentRow>(TABLES.payments, [
    Query.equal("registrationId", registrationId),
    Query.orderDesc("$createdAt"),
    Query.limit(1),
  ]);
  return rows[0] ?? null;
}

/** settings/payment is readable by signed-in users only. */
export async function fetchPaymentSettings(): Promise<PaymentSettings | null> {
  if (FIXTURES) return fx.FIXTURE_SETTINGS;
  const aw = getAppwrite();
  if (!aw) return null;
  try {
    return (await aw.tables.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.settings,
      rowId: SETTINGS_PAYMENT_ROW_ID,
    })) as unknown as PaymentSettings;
  } catch {
    return null;
  }
}

/** Page levels. The row is readable by everyone; anything unreadable falls back to hidden (fail closed). */
export async function fetchVisibility(): Promise<Visibility> {
  const dev = devVisibility();
  if (dev) return dev;
  const aw = getAppwrite();
  if (!aw) return DEFAULT_VISIBILITY;
  try {
    const row = await aw.tables.getRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.settings,
      rowId: SETTINGS_VISIBILITY_ROW_ID,
    });
    return parseVisibility(row as unknown as Record<string, unknown>);
  } catch {
    return DEFAULT_VISIBILITY;
  }
}
