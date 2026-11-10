import { LANDING_COPY } from "@/features/landing/constants";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";
import { LandingPublishMock } from "@/features/landing/components/landing-ui-mock";

export function LandingPublishing() {
  const { publishing } = LANDING_COPY;

  return (
    <LandingSection className="landing-section-defer">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <LandingReveal className="space-y-5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {publishing.eyebrow}
          </h2>
          <LandingHeading className="text-3xl sm:text-4xl">
            {publishing.headline}
          </LandingHeading>
          <LandingLead>{publishing.description}</LandingLead>
          <ul className="space-y-3 pt-2">
            {publishing.notes.map((note) => (
              <li
                key={note}
                className="flex gap-3 border-t border-border pt-3 text-sm text-foreground"
              >
                <span className="mt-1.5 size-1.5 shrink-0 bg-accent" aria-hidden />
                {note}
              </li>
            ))}
          </ul>
        </LandingReveal>
        <LandingReveal delayMs={90}>
          <LandingPublishMock />
        </LandingReveal>
      </div>
    </LandingSection>
  );
}
