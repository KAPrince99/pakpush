import Link from "next/link";
import {
  LANDING_BRAND,
  LANDING_COPY,
  LANDING_ROUTES,
} from "@/features/landing/constants";

export function LandingPage() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-8 bg-[var(--landing-ink)] px-6 text-white">
      <h1 className="font-display text-center text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
        {LANDING_BRAND}
      </h1>
      <Link
        href={LANDING_ROUTES.studio}
        className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--landing-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#d45303]"
      >
        {LANDING_COPY.studio}
      </Link>
    </main>
  );
}
