import { NextRequest, NextResponse } from "next/server";
import { getAppwrite } from "@/lib/appwrite/client";

/**
 * POST /api/submit-utr
 *
 * Client-side wrapper for the submit-utr Function. The Function does the actual
 * validation and write, as payments are not client-writable.
 */
export async function POST(req: NextRequest) {
  try {
    const aw = getAppwrite();
    if (!aw) {
      return NextResponse.json({ error: "appwrite_not_configured" }, { status: 500 });
    }

    const body = await req.json();
    const { registrationId, utr } = body;

    if (!registrationId || !utr) {
      return NextResponse.json({ error: "missing_fields" }, { status: 400 });
    }

    const result = await aw.functions.createExecution({
      functionId: "submit-utr",
      body: JSON.stringify({ registrationId, utr }),
      async: false,
    });

    if (result.responseStatusCode !== 200) {
      const data = JSON.parse(result.responseBody);
      return NextResponse.json({ error: data.error || "execution_failed" }, { status: 400 });
    }

    const data = JSON.parse(result.responseBody);
    return NextResponse.json(data);
  } catch (error) {
    console.error("submit-utr error:", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
