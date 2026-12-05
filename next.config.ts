import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Dev badge hidden only when capturing screenshots (SHOTS=1).
  devIndicators: process.env.SHOTS ? false : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
