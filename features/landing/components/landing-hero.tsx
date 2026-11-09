import {
  LANDING_COPY,
  LANDING_ROUTES,
  LANDING_SECTION_IDS,
} from "@/features/landing/constants";
import { LandingCtaLink } from "@/features/landing/components/landing-cta-link";
import { LandingHeroFlow } from "@/features/landing/components/landing-hero-flow";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import { LandingWorkflowVisual } from "@/features/landing/components/landing-workflow-visual";

/**
 * Specsight hero structure (desktop):
 * grid areas — "headline lede" / "ctas ." / "screen screen"
 * left headline + right lede, CTA row under headline, one full-width product screen.
 */
export function LandingHero() {
  const { hero } = LANDING_COPY;

  return (
    <section
      aria-label={hero.headline}
      className="overflow-hidden pt-16 sm:pt-20 lg:pt-24"
    >
      <div className="mx-auto grid max-w-[82.5rem] gap-x-8 gap-y-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(16rem,0.9fr)] lg:gap-x-12 lg:gap-y-8 lg:[grid-template-areas:'headline_lede'_'ctas_ctas'_'screen_screen']">
        <LandingReveal className="lg:[grid-area:headline]">
          <h1 className="font-display text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:max-w-[20ch] lg:text-[3.75rem] lg:leading-[1.05]">
            What if you could create product content and posts to all socials
            with just{" "}
            <mark className="bg-[color-mix(in_srgb,var(--warning)_42%,transparent)] px-1.5 text-foreground box-decoration-clone">
              one click
            </mark>
            ?
          </h1>
        </LandingReveal>

        <LandingReveal
          className="lg:self-end lg:justify-self-end lg:[grid-area:lede]"
          delayMs={40}
        >
          <LandingHeroFlow />
        </LandingReveal>

        <LandingReveal
          className="flex flex-wrap items-center gap-3 lg:[grid-area:ctas]"
          delayMs={70}
        >
          <LandingCtaLink
            href={LANDING_ROUTES.signUp}
            className="h-11 min-w-[8.5rem] px-5"
          >
            {hero.primaryCta}
          </LandingCtaLink>
          <LandingCtaLink
            href={`#${LANDING_SECTION_IDS.howItWorks}`}
            variant="secondary"
            className="h-11 min-w-[8.5rem] px-5"
          >
            {hero.secondaryCta}
          </LandingCtaLink>
        </LandingReveal>

        <LandingReveal
          className="pt-4 lg:pt-6 lg:[grid-area:screen]"
          delayMs={110}
        >
          <LandingWorkflowVisual />
        </LandingReveal>
      </div>

      <div className="h-16 sm:h-20" aria-hidden />
    </section>
  );
}
