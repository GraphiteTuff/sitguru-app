import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local fixture servers can verify a patched build without disturbing an existing dev server.
  distDir: process.env.SITGURU_LOCAL_PREVIEW_DIST || ".next",
  allowedDevOrigins: ["twentieth-turban-silver.ngrok-free.dev"],

  experimental: {
    serverActions: {
      bodySizeLimit: "600mb",
    },
  },

  // Videos stay on the CDN. Dynamic public/ reads must not pack them into
  // serverless traces (the events social function hit 391MB / 250MB).
  outputFileTracingExcludes: {
    "/*": ["./public/videos/**/*", "./sitguru-mobile/**/*"],
  },
  outputFileTracingIncludes: {
    "/api/reads/share/**": ["./public/images/reads/creators/**/*"],
    "/api/creators/kit/**": ["./public/images/brand/intern/sitguru-logo-cropped.png","./public/images/brand/intern/sitguru-full-logo-vector.svg","./public/images/brand/intern/sitguru-icon-transparent.svg","./public/images/brand/intern/sitguru-icon-green.svg","./public/images/brand/intern/sitguru-logo-dark.png","./public/images/reads/creators/coach-t/wave-avatar-192.webp"],
    "/api/onboarding/file": ["./private/onboarding/**/*"],
    "/api/social-card/**": ["./app/fonts/plus-jakarta-sans-latin.ttf.base64", "./public/images/sitguru-logo-cropped.png", "./public/images/partners/**/*", "./public/images/demo/**/*"],
  },

  turbopack: {
    root: process.cwd(),
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        port: "",
        pathname: "/**",
      },
      // Google / SerpApi discovery thumbnails (tbn0–tbn3 + archived serpapi hosts)
      {
        protocol: "https",
        hostname: "encrypted-tbn0.gstatic.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "encrypted-tbn1.gstatic.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "encrypted-tbn2.gstatic.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "encrypted-tbn3.gstatic.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "serpapi.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "mmtjhxnzuglbyumbsjhs.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
        port: "",
        pathname: "/**",
      },
    ],
  },

  async rewrites() {
    return [
      {
        // Preserve older social asset URLs after resolving Next.js
        // dynamic-segment conflict between [id] and [slug].
        source: "/api/community/events/:slug/social/:format",
        destination: "/api/community/events/social/:slug/:format",
      },
    ];
  },

  async redirects() {
    return [
      {
        source: "/partners/annabel-s-touch-chiropractic",
        destination: "/partners/spotlight/dr-gracyn-baldwin",
        permanent: true,
      },
      {
        source: "/help-center",
        destination: "/help",
        permanent: true,
      },
      {
        source: "/help-center/:path*",
        destination: "/help",
        permanent: true,
      },
      {
        source: "/community",
        destination: "/events",
        permanent: true,
      },
      {
        source: "/community/host",
        destination: "/events/host",
        permanent: true,
      },
      {
        source: "/community/events",
        destination: "/events",
        permanent: true,
      },
      {
        source: "/community/events/:slug",
        destination: "/events/:slug",
        permanent: true,
      },
      {
        source: "/admin/customer-intelligence",
        destination: "/admin/petparents",
        permanent: true,
      },
      {
        source: "/admin/customer-intelligence/export",
        destination: "/admin/petparents/export",
        permanent: true,
      },
      {
        source: "/admin/customers",
        destination: "/admin/petparents",
        permanent: true,
      },
      {
        source: "/admin/customers/:path*",
        destination: "/admin/petparents/:path*",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/help/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
