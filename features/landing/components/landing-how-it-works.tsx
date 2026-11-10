"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BufferServiceIcon } from "@/features/buffer/components/buffer-service-icon";
import {
  LANDING_ASSETS,
  LANDING_COPY,
  LANDING_SECTION_IDS,
} from "@/features/landing/constants";
import { LandingReveal } from "@/features/landing/components/landing-reveal";
import {
  LandingHeading,
  LandingLead,
  LandingSection,
} from "@/features/landing/components/landing-section";
import { LandingPrepareMock } from "@/features/landing/components/landing-ui-mock";
import { cn } from "@/lib/utils";

const STEP_COUNT = 4;

function getScrollParent(node: HTMLElement | null): HTMLElement | null {
  let current = node?.parentElement ?? null;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (
      overflowY === "auto" ||
      overflowY === "scroll" ||
      overflowY === "overlay"
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

export function LandingHowItWorks() {
  const { howItWorks } = LANDING_COPY;
  const [active, setActive] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const scroller = getScrollParent(track) ?? document.documentElement;

    const updateActive = () => {
      const trackRect = track.getBoundingClientRect();
      const scrollerRect =
        scroller === document.documentElement
          ? { top: 0, height: window.innerHeight }
          : scroller.getBoundingClientRect();

      const scrolled = scrollerRect.top - trackRect.top;
      const scrollable = Math.max(
        track.offsetHeight - scrollerRect.height,
        1,
      );
      const progress = Math.min(Math.max(scrolled / scrollable, 0), 0.999);
      const next = Math.min(
        STEP_COUNT - 1,
        Math.floor(progress * STEP_COUNT),
      );
      setActive((current) => (current === next ? current : next));
    };

    updateActive();
    scroller.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      scroller.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  function scrollToStep(index: number) {
    const track = trackRef.current;
    if (!track) return;

    const scroller = getScrollParent(track);
    const behavior = reduceMotion ? "auto" : "smooth";
    setActive(index);

    if (scroller) {
      const trackRect = track.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      const trackTop =
        trackRect.top - scrollerRect.top + scroller.scrollTop;
      const scrollable = Math.max(
        track.offsetHeight - scroller.clientHeight,
        1,
      );
      scroller.scrollTo({
        top: trackTop + ((index + 0.5) / STEP_COUNT) * scrollable,
        behavior,
      });
      return;
    }

    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
    window.scrollTo({
      top: trackTop + ((index + 0.5) / STEP_COUNT) * scrollable,
      behavior,
    });
  }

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
      </LandingReveal>

      <div
        ref={trackRef}
        className="relative mt-14 h-[320vh]"
        aria-label="How it works stages"
      >
        <div className="sticky top-16 flex h-[calc(100vh-4rem)] items-center sm:top-20 sm:h-[calc(100vh-5rem)]">
          <div className="grid h-[min(36rem,calc(100vh-6rem))] w-full grid-cols-1 gap-4 lg:grid-cols-[minmax(14rem,0.72fr)_minmax(0,1.28fr)] lg:gap-5">
            <ol className="flex flex-col justify-center gap-2">
              {howItWorks.steps.map((step, index) => {
                const isActive = index === active;

                return (
                  <li key={step.number}>
                    <button
                      type="button"
                      onClick={() => scrollToStep(index)}
                      className={cn(
                        "flex w-full flex-col gap-0.5 border px-3.5 py-2 text-left transition-colors duration-200 sm:px-4 sm:py-2.5",
                        isActive
                          ? "border-foreground bg-black text-white"
                          : "border-border bg-background/80 text-muted hover:border-foreground/40 hover:text-foreground",
                      )}
                      aria-current={isActive ? "step" : undefined}
                    >
                      <span
                        className={cn(
                          "font-mono text-[10px] tracking-[0.16em]",
                          isActive ? "text-white/70" : "text-muted",
                        )}
                      >
                        {step.number}
                      </span>
                      <span
                        className={cn(
                          "font-display text-sm font-semibold tracking-tight sm:text-base",
                          isActive ? "text-white" : "text-foreground",
                        )}
                      >
                        {step.title}
                      </span>
                      <span
                        className={cn(
                          "line-clamp-1 text-[11px] leading-snug sm:text-xs",
                          isActive ? "text-white/70" : "text-muted",
                        )}
                      >
                        {step.body}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="min-h-[18rem] overflow-hidden border border-border bg-white lg:min-h-0">
              <LiveStage active={active} reduceMotion={reduceMotion} />
            </div>
          </div>
        </div>
      </div>
    </LandingSection>
  );
}

function LiveStage({
  active,
  reduceMotion,
}: {
  active: number;
  reduceMotion: boolean;
}) {
  const assets = LANDING_ASSETS.howItWorks;
  const { stage } = LANDING_COPY.howItWorks;

  return (
    <div className="relative h-full min-h-[18rem] bg-white lg:min-h-full">
      <StagePanel active={active === 0} reduceMotion={reduceMotion}>
        <div className="flex h-full flex-col items-center justify-center gap-4 p-5 sm:p-8">
          <p className="text-xs tracking-[0.16em] text-muted uppercase">
            Everyday product photo
          </p>
          <div className="relative aspect-square w-full max-w-[22rem] overflow-hidden border border-border bg-hover sm:max-w-[26rem] lg:max-w-[30rem]">
            <Image
              src={assets.product.src}
              alt={assets.product.alt}
              fill
              sizes="(max-width: 640px) 352px, (max-width: 1024px) 416px, 480px"
              className="object-cover"
            />
          </div>
        </div>
      </StagePanel>

      <StagePanel active={active === 1} reduceMotion={reduceMotion}>
        <div className="flex h-full flex-col items-center justify-center gap-4 p-5 sm:p-8">
          <p className="text-xs tracking-[0.16em] text-muted uppercase">
            Sell-ready flat lay
          </p>
          <div className="relative aspect-square w-full max-w-[22rem] overflow-hidden border border-border bg-hover sm:max-w-[26rem] lg:max-w-[30rem]">
            <Image
              src={assets.flatLay.src}
              alt={assets.flatLay.alt}
              fill
              sizes="(max-width: 640px) 352px, (max-width: 1024px) 416px, 480px"
              className="object-cover"
            />
          </div>
        </div>
      </StagePanel>

      <StagePanel active={active === 2} reduceMotion={reduceMotion}>
        <div className="flex h-full items-center justify-center p-3 sm:p-4">
          <LandingPrepareMock
            className="aspect-[5/4] max-h-[24rem] w-full max-w-lg sm:max-h-[26rem]"
            image={{
              src: assets.flatLay.src,
              alt: assets.flatLay.alt,
              caption: stage.caption,
            }}
          />
        </div>
      </StagePanel>

      <StagePanel active={active === 3} reduceMotion={reduceMotion}>
        <div className="flex h-full flex-col items-center justify-center gap-5 p-5 sm:gap-6 sm:p-8">
          <div className="relative aspect-[4/5] w-full max-w-[10rem] overflow-hidden border border-border sm:max-w-[13rem]">
            <Image
              src={assets.flatLay.src}
              alt={assets.flatLay.alt}
              fill
              sizes="208px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {stage.channels.map((service) => (
              <span
                key={service}
                className="flex size-9 items-center justify-center border border-foreground bg-background"
              >
                <BufferServiceIcon service={service} className="size-4" />
              </span>
            ))}
          </div>
          <span className="bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            {stage.postCta}
          </span>
          <p className="text-xs tracking-[0.16em] text-muted uppercase">
            {stage.postedLabel} to all connected channels
          </p>
        </div>
      </StagePanel>
    </div>
  );
}

function StagePanel({
  active,
  reduceMotion,
  children,
}: {
  active: boolean;
  reduceMotion: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0",
        !reduceMotion && "transition-opacity duration-300 ease-out",
        active
          ? "z-10 opacity-100"
          : "pointer-events-none z-0 opacity-0",
      )}
      aria-hidden={!active}
    >
      {children}
    </div>
  );
}
