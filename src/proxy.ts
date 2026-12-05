import { NextResponse, type NextRequest } from "next/server";
import { canView, pageForPath } from "@/lib/visibility";
import { SESSION_COOKIE, getViewerRole, getVisibilityServer } from "@/lib/visibility-server";

/**
 * Page visibility gate for /schedule, /medals and /venues (and sub-routes).
 * A viewer below the page's level gets the site's normal 404, as if the URL
 * were mistyped: the request is rewritten to a path that doesn't exist, so
 * the status is a real 404 (a check inside the page would stream after a 200).
 * Pages the viewer can see but the public can't carry X-Robots-Tag: noindex.
 */
const MISSING = "/_not-found-page";

export async function proxy(req: NextRequest) {
  const page = pageForPath(req.nextUrl.pathname);
  if (!page) return NextResponse.next();

  const level = (await getVisibilityServer())[page.key];
  if (level === "public") return NextResponse.next();

  const role = await getViewerRole(req.cookies.get(SESSION_COOKIE)?.value);
  if (!canView(role, level)) return NextResponse.rewrite(new URL(MISSING, req.url));

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/schedule/:path*", "/medals/:path*", "/venues/:path*"],
};
