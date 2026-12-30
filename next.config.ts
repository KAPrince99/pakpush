import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHostname = supabaseUrl
  ? new URL(supabaseUrl).hostname
  : undefined;

const isProd = process.env.NODE_ENV === "production";
const tsconfigPath = isProd ? "tsconfig.build.json" : "tsconfig.json";

// #region agent log
fetch("http://127.0.0.1:7540/ingest/faa147ba-8f95-40d2-8986-ebadf869f56d",{method:"POST",headers:{"Content-Type":"application/json","X-Debug-Session-Id":"050412"},body:JSON.stringify({sessionId:"050412",runId:"post-fix",hypothesisId:"E",location:"next.config.ts:tsconfigPath",message:"Next config selected TypeScript project",data:{nodeEnv:process.env.NODE_ENV??null,isProd,tsconfigPath},timestamp:Date.now()})}).catch(()=>{});
// #endregion

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "@react-pdf/renderer", "sharp"],
  typescript: {
    // next build should typecheck .next/types, not leftover .next/dev/types.
    // Next 16.2.9's Windows filter uses backslash paths, so TypeScript still
    // includes the dev types unless the production tsconfig excludes them.
    tsconfigPath,
  },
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
