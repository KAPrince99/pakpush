import { LANDING_COPY } from "@/features/landing/constants";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import { LandingSection } from "@/features/landing/components/landing-section";
import { cn } from "@/lib/utils";

export function LandingProblem() {
  const { problem } = LANDING_COPY;

  return (
    <LandingSection
      aria-label={problem.headline}
      className="landing-section-defer border-y border-border/60 bg-surface/70"
    >
      <LandingReveal className="w-full space-y-5">
        <h2 className="font-display w-full text-pretty text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.75rem] lg:leading-[1.05]">
          {problem.headline}
        </h2>
        <p className="w-full max-w-none text-pretty text-base leading-relaxed text-muted sm:text-lg lg:text-xl lg:leading-8">
          {problem.description}
        </p>
      </LandingReveal>

      <LandingReveal className="mt-14" delayMs={80}>
        <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
          <ComparisonPanel
            label={problem.oldWay.label}
            steps={problem.oldWay.steps}
            tone="muted"
          />
          <ComparisonPanel
            label={problem.withPakpush.label}
            steps={problem.withPakpush.steps}
            tone="emphasis"
          />
        </div>
      </LandingReveal>
    </LandingSection>
  );
}

function ComparisonPanel({
  label,
  title,
  steps,
  tone,
}: {
  label: string;
  title?: string;
  steps: readonly string[];
  tone: "muted" | "emphasis";
}) {
  const muted = tone === "muted";

  return (
    <div
      className={cn(
        "flex h-full flex-col border border-border p-5 sm:p-6",
        muted ? "bg-background/70" : "bg-background",
      )}
    >
      <div className="mb-5 border-b border-border pb-4">
        <p
          className={cn(
            "text-sm font-medium tracking-[0.16em] uppercase sm:text-base",
            muted ? "text-muted" : "text-foreground",
          )}
        >
          {label}
        </p>
      </div>

      {title ? (
        <h3 className="font-display mb-5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h3>
      ) : null}

      <ul className="flex flex-1 flex-col gap-0">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <div className="flex w-6 flex-col items-center">
              <span
                className={cn(
                  "mt-2 size-2.5 shrink-0",
                  muted ? "bg-warning" : "bg-accent",
                )}
                aria-hidden
              />
              {index < steps.length - 1 ? (
                <span
                  className={cn(
                    "mt-1 w-px flex-1",
                    muted ? "bg-border" : "bg-foreground/20",
                  )}
                  aria-hidden
                />
              ) : null}
            </div>
            <p
              className={cn(
                "pb-5 text-base leading-relaxed sm:text-lg",
                muted ? "text-muted" : "text-foreground",
                index === steps.length - 1 && "pb-0",
              )}
            >
              {step}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
