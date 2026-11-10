import Image from "next/image";
import type { ReactNode } from "react";
import {
  LANDING_ASSETS,
  LANDING_COPY,
  LANDING_SECTION_IDS,
} from "@/features/landing/constants";
import { LandingCompareContainer } from "@/features/landing/components/landing-compare-container";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";
import { LandingPrepareMock } from "@/features/landing/components/landing-ui-mock";
import { cn } from "@/lib/utils";

export function LandingFeatures() {
  return (
    <>
      <LandingSection
        id={LANDING_SECTION_IDS.features}
        className="landing-section-defer"
      >
        <LandingReveal className="mx-auto max-w-3xl space-y-5 text-center">
          <LandingHeading>
            {LANDING_COPY.featuresIntro.headline}
          </LandingHeading>
          <LandingLead className="mx-auto text-center">
            {LANDING_COPY.featuresIntro.description}
          </LandingLead>
        </LandingReveal>
      </LandingSection>

      <FeatureRow
        title={LANDING_COPY.flatLay.eyebrow}
        description={LANDING_COPY.flatLay.description}
        reverse={false}
        demo={<FlatLayDemo />}
      />

      <FeatureRow
        title={LANDING_COPY.onModel.eyebrow}
        description={LANDING_COPY.onModel.description}
        reverse
        demo={<OnModelDemo />}
      />

      <FeatureRow
        title={LANDING_COPY.imageReference.eyebrow}
        description={LANDING_COPY.imageReference.description}
        reverse={false}
        demo={<ImageReferenceDemo />}
      />

      <FeatureRow
        title={LANDING_COPY.prepare.eyebrow}
        headline={LANDING_COPY.prepare.headline}
        description={LANDING_COPY.prepare.description}
        reverse
        demo={<LandingPrepareMock />}
      />
    </>
  );
}

function FeatureRow({
  title,
  headline,
  description,
  demo,
  reverse,
}: {
  title: string;
  headline?: string;
  description: string;
  demo: ReactNode;
  reverse: boolean;
}) {
  return (
    <LandingSection className="landing-section-defer pt-4 sm:pt-6">
      <div
        className={cn(
          "grid items-center gap-10 lg:grid-cols-2 lg:gap-16",
          reverse && "lg:[&>*:first-child]:order-2",
        )}
      >
        <LandingReveal className="space-y-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h2>
          {headline ? (
            <p className="text-lg font-medium leading-snug text-foreground sm:text-xl">
              {headline}
            </p>
          ) : null}
          <LandingLead>{description}</LandingLead>
        </LandingReveal>
        <LandingReveal delayMs={80}>{demo}</LandingReveal>
      </div>
    </LandingSection>
  );
}

function FlatLayDemo() {
  return (
    <LandingCompareContainer>
      <div className="grid h-full grid-cols-2 gap-3 sm:gap-4">
        <div className="relative h-full overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
          <Image
            src="/landing/flatlay-before.jpg"
            alt="Ordinary product photo of a shirt on a hanger"
            fill
            sizes="(max-width: 768px) 45vw, 280px"
            className="object-cover"
          />
        </div>
        <div className="relative h-full overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
          <Image
            src="/landing/flatlay-after.webp"
            alt="Professional flat lay of the same shirt"
            fill
            sizes="(max-width: 768px) 45vw, 280px"
            className="object-cover"
          />
        </div>
      </div>
    </LandingCompareContainer>
  );
}

function OnModelDemo() {
  const { onModel } = LANDING_ASSETS;

  return (
    <LandingCompareContainer className="aspect-[4/3]">
      <div className="grid h-full grid-cols-[minmax(0,0.38fr)_minmax(0,0.62fr)] gap-3 sm:gap-4">
        {/* Left: smaller Top + Bottom, vertically centered */}
        <div className="flex flex-col items-center justify-center gap-3 sm:gap-4">
          <div className="relative aspect-[4/5] w-[78%] overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
            <Image
              src={onModel.topSrc!}
              alt={onModel.topAlt ?? "Top garment"}
              fill
              sizes="(max-width: 768px) 28vw, 140px"
              className="object-contain"
            />
          </div>
          <div className="relative aspect-[4/5] w-[78%] overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
            <Image
              src={onModel.bottomSrc!}
              alt={onModel.bottomAlt ?? "Bottom garment"}
              fill
              sizes="(max-width: 768px) 28vw, 140px"
              className="object-contain"
            />
          </div>
        </div>

        {/* Right: full-height result */}
        <div className="relative h-full min-h-0 overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
          <Image
            src={onModel.frontSrc!}
            alt={onModel.frontAlt ?? "Model wearing the outfit"}
            fill
            sizes="(max-width: 768px) 55vw, 340px"
            className="object-cover"
          />
        </div>
      </div>
    </LandingCompareContainer>
  );
}

function ImageReferenceDemo() {
  const pair = LANDING_ASSETS.imageReference[0];

  return (
    <LandingCompareContainer>
      <div className="grid h-full grid-cols-2 gap-3 sm:gap-4">
        <div className="relative h-full overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
          <Image
            src={pair.referenceSrc}
            alt={pair.referenceAlt}
            fill
            sizes="(max-width: 768px) 45vw, 280px"
            className="object-cover"
          />
        </div>
        <div className="relative h-full overflow-hidden bg-[#d6d6d5] dark:bg-[#222628]">
          <Image
            src={pair.generatedSrc}
            alt={pair.generatedAlt}
            fill
            sizes="(max-width: 768px) 45vw, 280px"
            className="object-cover"
          />
        </div>
      </div>
    </LandingCompareContainer>
  );
}
