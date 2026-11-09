import {
  LANDING_COPY,
  LANDING_SECTION_IDS,
} from "@/features/landing/constants";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";

export function LandingHowItWorks() {
  const { howItWorks } = LANDING_COPY;

  return (
    <LandingSection
      id={LANDING_SECTION_IDS.howItWorks}
      className="border-y border-border/60 bg-surface/70"
    >
      <LandingReveal className="mx-auto max-w-3xl space-y-5 text-center">
        <LandingHeading>{howItWorks.headline}</LandingHeading>
        <LandingLead className="mx-auto text-center">
          {howItWorks.description}
        </LandingLead>
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-sm text-muted">
          {howItWorks.trust.map((item) => (
            <li key={item} className="inline-flex items-center gap-2">
              <span className="size-1.5 bg-accent" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </LandingReveal>

      <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {howItWorks.steps.map((step, index) => (
          <LandingReveal key={step.number} delayMs={index * 70}>
            <li className="relative h-full space-y-4 border border-border bg-background p-5 sm:p-6">
              <span className="font-mono text-sm tracking-[0.16em] text-accent">
                {step.number}
              </span>
              <h3 className="font-display text-xl font-semibold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{step.body}</p>
            </li>
          </LandingReveal>
        ))}
      </ol>
    </LandingSection>
  );
}
