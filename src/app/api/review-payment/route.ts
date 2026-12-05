import { NextRequest, NextResponse } from "next/server";
import { getAppwrite } from "@/lib/appwrite/client";

/**
 * POST /api/review-payment
 *
 * Client-side wrapper for the review-payment Function. Admin-only.
 */
export async function POST(req: NextRequest) {
  try {
    const aw = getAppwrite();
    if (!aw) {
      return NextResponse.json({ error: "appwrite_not_configured" }, { status: 500 });
    }

    const body = await req.json();
    const { paymentId, action, reason } = body;

    if (!paymentId || !action) {
      return NextResponse.json({ error: "missing_fields" }, { status: 400 });
    }

    const result = await aw.functions.createExecution({
      functionId: "review-payment",
      body: JSON.stringify({ paymentId, action, reason }),
      async: false,
    });

    if (result.responseStatusCode !== 200) {
      const data = JSON.parse(result.responseBody);
      return NextResponse.json({ error: data.error || "execution_failed" }, { status: 400 });
    }

    const data = JSON.parse(result.responseBody);
    return NextResponse.json(data);
  } catch (error) {
    console.error("review-payment error:", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
