import Link from "next/link";
import {
  LANDING_BRAND,
  LANDING_COPY,
  LANDING_ROUTES,
} from "@/features/landing/constants";
import { ThemeToggle } from "@/features/theme/theme-toggle";

export function LandingPage() {
  return (
    <main className="relative flex min-h-full flex-1 flex-col items-center justify-center gap-8 bg-background px-6 text-foreground">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <h1 className="font-display text-center text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
        {LANDING_BRAND}
      </h1>
      <Link
        href={LANDING_ROUTES.studio}
        className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        {LANDING_COPY.studio}
      </Link>
    </main>
  );
}
