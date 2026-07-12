import Link from "next/link";
import {
  LANDING_BRAND,
  LANDING_COPY,
  LANDING_IMAGES,
  LANDING_ROUTES,
} from "@/features/landing/constants";

export function LandingHero() {
  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden bg-[var(--landing-ink)] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LANDING_IMAGES.hero.src}
        alt={LANDING_IMAGES.hero.alt}
        className="landing-hero-image absolute inset-0 h-full w-full object-cover object-[center_20%]"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[var(--landing-ink)] via-[var(--landing-ink)]/55 to-[var(--landing-ink)]/25"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[var(--landing-ink)]/80 via-[var(--landing-ink)]/35 to-transparent"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5 sm:px-8">
        <span className="font-display text-lg font-semibold tracking-tight sm:text-xl">
          {LANDING_BRAND}
        </span>
        <nav className="flex items-center gap-3 sm:gap-4">
          <Link
            href={LANDING_ROUTES.signIn}
            className="text-sm font-medium text-white/80 transition-colors hover:text-white"
          >
            {LANDING_COPY.signIn}
          </Link>
          <Link
            href={LANDING_ROUTES.openStudio}
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-paper)]"
          >
            {LANDING_COPY.openStudio}
          </Link>
        </nav>
      </header>

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-7xl flex-col justify-end px-6 pb-16 pt-24 sm:px-8 sm:pb-20 lg:pb-24">
        <div className="max-w-xl space-y-5 sm:space-y-6">
          <p className="landing-rise font-display text-5xl font-bold leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
            {LANDING_BRAND}
          </p>
          <h1 className="landing-rise-delay text-2xl font-medium leading-snug tracking-tight text-white sm:text-3xl lg:text-4xl">
            {LANDING_COPY.headline}
          </h1>
          <p className="landing-fade max-w-md text-base leading-relaxed text-white/75 sm:text-lg">
            {LANDING_COPY.support}
          </p>
          <div className="landing-fade flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={LANDING_ROUTES.openStudio}
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--landing-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#d45303]"
            >
              {LANDING_COPY.openStudio}
            </Link>
            <Link
              href={LANDING_ROUTES.signIn}
              className="inline-flex h-12 items-center justify-center rounded-lg border border-white/30 bg-white/5 px-6 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:border-white/50 hover:bg-white/10"
            >
              {LANDING_COPY.signIn}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
