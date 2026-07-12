import {
  LANDING_COPY,
  LANDING_IMAGES,
} from "@/features/landing/constants";

export function LandingProof() {
  return (
    <section className="bg-[var(--landing-paper)] text-[var(--landing-ink)]">
      <div className="mx-auto max-w-7xl px-6 py-16 sm:px-8 sm:py-20 lg:py-24">
        <div className="mb-10 max-w-2xl space-y-3 sm:mb-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {LANDING_COPY.proofTitle}
          </h2>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--landing-muted)]">
            {LANDING_COPY.proofSteps}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px bg-[var(--landing-ink)]/10 sm:grid-cols-3">
        {LANDING_IMAGES.proof.map((image) => (
          <div
            key={image.src}
            className="relative aspect-[3/4] overflow-hidden bg-[var(--landing-ink)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.src}
              alt={image.alt}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
