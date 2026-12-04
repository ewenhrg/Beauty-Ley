import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  poweredByHeader: false,
  experimental: {
    // Two root layouts (public site per language + admin) → one 404 for unmatched URLs.
    globalNotFound: true,
    serverActions: {
      // Flyer photo uploads (raw + multipart overhead), then compressed with sharp.
      bodySizeLimit: "9mb",
    },
  },
  images: {
    // Photos uploaded from /admin (page photos, gallery) live on Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [60, 75],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      {
        // Baseline hardening for every response. No script/style CSP yet: Next
        // inline scripts and Vercel Analytics would need nonces first.
        source: "/:path*",
        headers: [
          // Nobody may frame the site (clickjacking on /admin).
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
        ],
      },
      {
        // Photos in /public rarely change: let browsers and the CDN keep them.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
