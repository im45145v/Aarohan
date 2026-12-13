/**
 * SBI ePay Aggregator-Hosted return URL.
 *
 * The bank POSTs `encData` here (cross-site form post). We never decrypt on
 * Netlify — the opaque payload is forwarded to the Appwrite Function
 * `sbi-epay-callback`, which holds the merchant key, double-verifies with SBI,
 * and updates the payment row. Then we 303 the browser to the dashboard.
 *
 * Requires server env: APPWRITE_API_KEY (plus the usual public Appwrite + site URL).
 */
import { Client, Functions } from "node-appwrite";
import { NextResponse, type NextRequest } from "next/server";
import { publicConfig } from "@/config/env";
import { SBI_EPAY_CALLBACK_FUNCTION_ID } from "@/lib/appwrite/ids";

export const runtime = "nodejs";

function dashboardRedirect(result: "success" | "failed" | "error", detail?: string) {
  const url = new URL("/dashboard", publicConfig.siteUrl);
  url.searchParams.set("payment", result);
  if (detail) url.searchParams.set("reason", detail);
  return NextResponse.redirect(url, 303);
}

function extractEncData(form: FormData, text: string): string | null {
  const fromForm = form.get("encData") ?? form.get("EncData");
  if (typeof fromForm === "string" && fromForm.trim()) return fromForm.trim();

  try {
    const params = new URLSearchParams(text);
    const v = params.get("encData") ?? params.get("EncData");
    if (v?.trim()) return v.trim();
  } catch {
    /* ignore */
  }

  try {
    const json = JSON.parse(text) as { encData?: unknown; EncData?: unknown };
    if (typeof json.encData === "string" && json.encData.trim()) return json.encData.trim();
    if (typeof json.EncData === "string" && json.EncData.trim()) return json.EncData.trim();
  } catch {
    /* ignore */
  }
  return null;
}

async function handleCallback(req: NextRequest) {
  const apiKey = process.env.APPWRITE_API_KEY ?? "";
  if (!apiKey || !publicConfig.appwrite.endpoint || !publicConfig.appwrite.projectId) {
    return dashboardRedirect("error", "not_configured");
  }

  const contentType = req.headers.get("content-type") ?? "";
  const text = await req.text();
  let encData: string | null = null;

  if (contentType.includes("multipart/form-data") || contentType.includes("application/x-www-form-urlencoded")) {
    // Re-parse from text for urlencoded; for multipart, rebuild FormData from request clone is hard after text().
    // SBI typically posts application/x-www-form-urlencoded.
    const form = new URLSearchParams(text);
    encData = form.get("encData") ?? form.get("EncData");
    if (encData) encData = encData.trim();
  } else {
    encData = extractEncData(new FormData(), text);
  }

  if (!encData) return dashboardRedirect("error", "missing_enc_data");

  try {
    const client = new Client()
      .setEndpoint(publicConfig.appwrite.endpoint)
      .setProject(publicConfig.appwrite.projectId)
      .setKey(apiKey);
    const functions = new Functions(client);
    const exec = await functions.createExecution({
      functionId: SBI_EPAY_CALLBACK_FUNCTION_ID,
      body: JSON.stringify({ encData }),
      async: false,
    });

    let body: { ok?: boolean; status?: string; error?: string } = {};
    try {
      body = JSON.parse(exec.responseBody || "{}") as typeof body;
    } catch {
      return dashboardRedirect("error", "bad_function_response");
    }

    if (exec.responseStatusCode >= 500) {
      return dashboardRedirect("error", body.error ?? "server_error");
    }
    if (!body.ok) {
      return dashboardRedirect("error", body.error ?? "callback_rejected");
    }
    if (body.status === "verified") return dashboardRedirect("success");
    if (body.status === "failed") return dashboardRedirect("failed");
    return dashboardRedirect("error", body.error ?? "unknown");
  } catch {
    return dashboardRedirect("error", "relay_failed");
  }
}

export async function POST(req: NextRequest) {
  return handleCallback(req);
}

/** Some bank test benches issue a GET; treat as a soft bounce to the dashboard. */
export async function GET() {
  return dashboardRedirect("error", "invalid_method");
}
