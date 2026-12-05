import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { publicConfig } from "@/config/env";
import { GATED_PAGES } from "@/lib/visibility";
import { getVisibilityServer } from "@/lib/visibility-server";

/**
 * Lists a gated page only while it is public, so a hidden page leaves no trace
 * here. Refreshed about once a minute, which is how fast a visibility change
 * reaches crawlers' view of the sitemap.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  const visibility = await getVisibilityServer();
  const base = publicConfig.siteUrl;
  const open = GATED_PAGES.filter((p) => visibility[p.key] === "public").map((p) => p.href);
  return ["/", "/register", ...open].map((path) => ({ url: `${base}${path === "/" ? "" : path}` }));
}
