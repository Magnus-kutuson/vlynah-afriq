import path from "node:path";
import type { NextConfig } from "next";

// Sent with every page: stop other sites putting the shop in a frame (to trick
// clicks), keep browsers on HTTPS, and limit what pages may load or do.
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self' https://accounts.google.com",
      "object-src 'none'",
      // Only on the live site: localhost has no HTTPS, so this would break development.
      ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Browsers only act on this over HTTPS, so it's harmless on localhost.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Room for a 5 MB receipt, or 4 product photos of up to 5 MB, plus the form.
      bodySizeLimit: "22mb",
    },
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
