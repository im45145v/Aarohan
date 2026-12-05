import type { MetadataRoute } from "next";
import { FEST } from "@/data/fest";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${FEST.name} · Inter-IIM Sports Fest`,
    short_name: FEST.name,
    description: FEST.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#212629",
    theme_color: "#212629",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/brand/aarohan-favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
