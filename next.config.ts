import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHostname = supabaseUrl
  ? new URL(supabaseUrl).hostname
  : undefined;

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "@react-pdf/renderer", "sharp"],
  // sharp 0.35's libvips .so is loaded via dlopen and is missed by Next 16.2 file tracing.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/@img/sharp-libvips-linux-x64/**"],
  },
  experimental: {
    serverActions: {
      // Model gen can send up to 4 × 10MB identity photos; reference up to 2.
      bodySizeLimit: "45mb",
    },
    // Next 15+ defaults dynamic client cache to 0s, so every revisit refetches
    // RSC and flashes loading.tsx. Keep recently visited pages warm.
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  images: {
    remotePatterns: [
      ...(supabaseHostname
        ? [{ protocol: "https" as const, hostname: supabaseHostname }]
        : []),
      { protocol: "https" as const, hostname: "**.supabase.co" },
      { protocol: "https" as const, hostname: "**.buffer.com" },
      { protocol: "https" as const, hostname: "**.bufferapp.com" },
      { protocol: "https" as const, hostname: "**.cloudfront.net" },
    ],
  },
};

export default nextConfig;
