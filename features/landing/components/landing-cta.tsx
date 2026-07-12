import Link from "next/link";
import { LANDING_COPY, LANDING_ROUTES } from "@/features/landing/constants";

export function LandingCta() {
  return (
    <section className="bg-[var(--landing-ink)] text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-6 py-20 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-24">
        <p className="font-display max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
          {LANDING_COPY.closing}
        </p>
        <Link
          href={LANDING_ROUTES.openStudio}
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-[var(--landing-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#d45303]"
        >
          {LANDING_COPY.openStudio}
        </Link>
      </div>
    </section>
  );
}
