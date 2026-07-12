import { LandingCta } from "@/features/landing/components/landing-cta";
import { LandingHero } from "@/features/landing/components/landing-hero";
import { LandingProof } from "@/features/landing/components/landing-proof";

export function LandingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LandingHero />
      <LandingProof />
      <LandingCta />
    </div>
  );
}
