import { LandingFaq } from "@/features/landing/components/landing-faq";
import { LandingFeatures } from "@/features/landing/components/landing-features";
import { LandingFinalCta } from "@/features/landing/components/landing-final-cta";
import { LandingFooter } from "@/features/landing/components/landing-footer";
import { LandingHero } from "@/features/landing/components/landing-hero";
import { LandingHowItWorks } from "@/features/landing/components/landing-how-it-works";
import { LandingNav } from "@/features/landing/components/landing-nav";
import { LandingProblem } from "@/features/landing/components/landing-problem";
import { LandingPublishing } from "@/features/landing/components/landing-publishing";
import { LandingResults } from "@/features/landing/components/landing-results";

export function LandingPage() {
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-y-contain bg-background text-foreground">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingProblem />
        <LandingFeatures />
        <LandingHowItWorks />
        <LandingPublishing />
        <LandingResults />
        <LandingFaq />
        <LandingFinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
