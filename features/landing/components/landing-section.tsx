import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function LandingSection({
  id,
  children,
  className,
  containedClassName,
  "aria-label": ariaLabel,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  containedClassName?: string;
  "aria-label"?: string;
}) {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      className={cn("scroll-mt-24 py-20 sm:py-28", className)}
    >
      <div
        className={cn(
          "mx-auto w-full max-w-6xl px-5 sm:px-8",
          containedClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function LandingEyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">
      {children}
    </p>
  );
}

export function LandingHeading({
  children,
  className,
  as: Tag = "h2",
}: {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <Tag
      className={cn(
        "font-display text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function LandingLead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg",
        className,
      )}
    >
      {children}
    </p>
  );
}
