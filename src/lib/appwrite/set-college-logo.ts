"use client";

import { getAppwrite } from "./client";

export class LogoUploadError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const MESSAGES: Record<string, string> = {
  unauthenticated: "Your session ended. Sign in again.",
  forbidden: "You don't have permission to upload a logo for this college.",
  missing_fields: "Please select a file to upload.",
  invalid_mime_type: "Only PNG, JPG, and WebP images are allowed.",
  file_too_large: "The file is too large. Maximum size is 2 MB.",
  college_not_found: "College not found.",
  server_error: "We couldn't upload the logo. Try again in a moment.",
};

export function logoUploadMessage(e: unknown): string {
  if (e instanceof LogoUploadError) {
    return MESSAGES[e.code] ?? "We couldn't upload the logo. Try again in a moment.";
  }
  return "We couldn't reach the server. Check your connection and try again.";
}

export async function uploadCollegeLogo(
  collegeSlug: string,
  file: File,
): Promise<{ fileId: string }> {
  const aw = getAppwrite();
  if (!aw) throw new LogoUploadError("not_configured");

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);

  const exec = await aw.functions.createExecution({
    functionId: "set-college-logo",
    body: JSON.stringify({
      collegeSlug,
      file: base64,
      mimeType: file.type,
    }),
    async: false,
  });

  let body: { ok?: boolean; fileId?: string; error?: string } = {};
  try {
    body = JSON.parse(exec.responseBody || "{}");
  } catch {
    /* non-JSON response */
  }

  if (exec.responseStatusCode >= 400 || !body.ok || !body.fileId) {
    throw new LogoUploadError(body.error ?? "server_error");
  }

  return { fileId: body.fileId };
}
