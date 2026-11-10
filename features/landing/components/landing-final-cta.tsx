import { LANDING_COPY, LANDING_ROUTES } from "@/features/landing/constants";
import { LandingCtaLink } from "@/features/landing/components/landing-cta-link";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";

export function LandingFinalCta() {
  const { finalCta } = LANDING_COPY;

  return (
    <LandingSection className="landing-section-defer pb-24 sm:pb-32">
      <LandingReveal className="mx-auto max-w-3xl space-y-6 text-center">
        <LandingHeading>{finalCta.headline}</LandingHeading>
        <LandingLead className="mx-auto text-center">
          {finalCta.description}
        </LandingLead>
        <LandingCtaLink
          href={LANDING_ROUTES.signUp}
          className="h-12 min-w-[11rem] px-6"
        >
          {finalCta.cta}
        </LandingCtaLink>
      </LandingReveal>
    </LandingSection>
  );
}
