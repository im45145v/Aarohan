import { NextResponse, type NextRequest } from "next/server";
import { publicConfig } from "@/config/env";
import { SESSION_COOKIE, SESSION_COOKIE_MAX_AGE, jwtIsValid } from "@/lib/visibility-server";

/**
 * Mirrors the browser's Appwrite session into a short-lived first-party cookie
 * so the proxy can decide who may see a page. The browser sends a fresh JWT;
 * we only store it after Appwrite confirms it, and every use is re-verified
 * with Appwrite, so a forged cookie gets nothing.
 */
const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function POST(req: NextRequest) {
  let body: { jwt?: unknown; mock?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  let value: string | null = null;
  if (typeof body.mock === "string" && publicConfig.dev.mockAuth) value = `mock:${body.mock}`;
  else if (typeof body.jwt === "string" && (await jwtIsValid(body.jwt))) value = body.jwt;
  if (!value) return NextResponse.json({ ok: false }, { status: 401 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, value, { ...cookieBase, maxAge: SESSION_COOKIE_MAX_AGE });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
  return res;
}
