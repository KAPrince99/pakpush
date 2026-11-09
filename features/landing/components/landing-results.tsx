import Image from "next/image";
import { LANDING_ASSETS, LANDING_COPY } from "@/features/landing/constants";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";

export function LandingResults() {
  const { results } = LANDING_COPY;

  return (
    <LandingSection>
      <LandingReveal className="mx-auto max-w-3xl space-y-5 text-center">
        <LandingHeading>{results.headline}</LandingHeading>
        <LandingLead className="mx-auto text-center">
          {results.description}
        </LandingLead>
      </LandingReveal>

      <div className="mx-auto mt-12 grid max-w-4xl grid-cols-3 gap-4 sm:gap-5">
        {LANDING_ASSETS.results.map((item, index) => (
          <LandingReveal key={item.src} delayMs={(index % 3) * 50}>
            <div className="relative aspect-square overflow-hidden bg-[#f1f1f0] dark:bg-[#1a1d1f]">
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 768px) 30vw, 180px"
                className="object-contain"
              />
            </div>
          </LandingReveal>
        ))}
      </div>
    </LandingSection>
  );
}
