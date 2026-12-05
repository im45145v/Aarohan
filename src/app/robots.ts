import type { MetadataRoute } from "next";
import { publicConfig } from "@/config/env";

/**
 * Only never-public areas are disallowed. Gated pages are deliberately not
 * named here: while hidden they are 404s and robots.txt must not hint at them.
 * Gated pages a non-public audience can open are served with X-Robots-Tag: noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/poc", "/api/", "/auth/"] },
    sitemap: `${publicConfig.siteUrl}/sitemap.xml`,
  };
}
