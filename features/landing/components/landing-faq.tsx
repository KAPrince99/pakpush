"use client";

import { useState } from "react";
import {
  LANDING_FAQ,
  LANDING_SECTION_IDS,
} from "@/features/landing/constants";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";
import { cn } from "@/lib/utils";

export function LandingFaq() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = LANDING_FAQ[activeIndex] ?? LANDING_FAQ[0]!;

  return (
    <LandingSection
      id={LANDING_SECTION_IDS.faq}
      className="landing-section-defer border-t border-border/60"
    >
      <LandingReveal className="mx-auto max-w-3xl space-y-4 text-center">
        <LandingHeading>Questions?</LandingHeading>
        <LandingLead className="mx-auto text-center">
          Ask anything about Pakpush and get a clear answer about what exists
          today.
        </LandingLead>
      </LandingReveal>

      <LandingReveal className="mx-auto mt-10 max-w-3xl" delayMs={60}>
        <div className="flex flex-wrap justify-center gap-2">
          {LANDING_FAQ.map((item, index) => {
            const selected = activeIndex === index;
            return (
              <button
                key={item.question}
                type="button"
                aria-pressed={selected}
                className={cn(
                  "border px-3 py-2 text-left text-sm transition",
                  selected
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-foreground hover:bg-hover",
                )}
                onClick={() => setActiveIndex(index)}
              >
                {item.chip}
              </button>
            );
          })}
        </div>

        <div
          className="mt-8 border border-border bg-surface px-5 py-6 sm:px-8 sm:py-8"
          role="region"
          aria-live="polite"
        >
          <h3 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {active.question}
          </h3>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {active.answer}
          </p>
        </div>
      </LandingReveal>
    </LandingSection>
  );
}
