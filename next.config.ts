import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHostname = supabaseUrl
  ? new URL(supabaseUrl).hostname
  : undefined;

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "@react-pdf/renderer"],
  experimental: {
    serverActions: {
      // Model gen can send up to 4 × 10MB identity photos; reference up to 2.
      bodySizeLimit: "45mb",
    },
  },
  images: {
    remotePatterns: [
      ...(supabaseHostname
        ? [{ protocol: "https" as const, hostname: supabaseHostname }]
        : []),
      { protocol: "https" as const, hostname: "**.supabase.co" },
    ],
  },
};

export default nextConfig;
