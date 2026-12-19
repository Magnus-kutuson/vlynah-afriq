import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  images: {
    // 75 is the default for photos; 40 is for the darkened background behind the "Values" section.
    qualities: [40, 75],
  },
  partialPrefetching: true,
  turbopack: {
    // This folder is the project root. Without this, a stray package-lock.json in
    // the user folder makes Next.js look above the project.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
