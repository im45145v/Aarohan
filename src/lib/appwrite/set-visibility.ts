"use client";

import { publicConfig } from "@/config/env";
import type { Visibility } from "@/lib/visibility";
import { getAppwrite } from "./client";
import { SET_VISIBILITY_FUNCTION_ID } from "./ids";

/**
 * Saves page visibility through the admin-only set-visibility Function, which
 * also syncs the read permissions of events, venues and results. Dev mock mode
 * skips the network.
 */
export async function saveVisibility(levels: Visibility): Promise<void> {
  if (publicConfig.dev.mockAuth) return;
  const aw = getAppwrite();
  if (!aw) throw new Error("not_configured");
  const exec = await aw.functions.createExecution({
    functionId: SET_VISIBILITY_FUNCTION_ID,
    body: JSON.stringify(levels),
    async: false,
  });
  let body: { ok?: boolean; error?: string } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON response */
  }
  if (exec.responseStatusCode >= 400 || !body.ok) throw new Error(body.error ?? "server_error");
}
