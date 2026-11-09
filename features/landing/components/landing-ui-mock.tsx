import Image from "next/image";
import { Music, Plus, Send, Smile, Trash2, X } from "lucide-react";
import { BufferServiceIcon } from "@/features/buffer/components/buffer-service-icon";
import { LANDING_ASSETS } from "@/features/landing/constants";
import { LandingCompareContainer } from "@/features/landing/components/landing-compare-container";
import { LandingProductStage } from "@/features/landing/components/landing-product-stage";
import { cn } from "@/lib/utils";

const MOCK_CHANNELS = [
  { id: "ig", name: "YS", service: "instagram" },
  { id: "fb", name: "YS", service: "facebook" },
  { id: "x", name: "YS", service: "x" },
  { id: "li", name: "YS", service: "linkedin" },
] as const;

/** Compact static replica of BufferPostSheet for the Content preparation feature row. */
export function LandingPrepareMock() {
  const image = LANDING_ASSETS.workflow.post;
  const captionLength = image.caption.length;

  return (
    <LandingCompareContainer className="aspect-[16/11] max-w-2xl p-2.5 sm:p-3">
      {/* Inner sheet card — mirrors BufferPostFrame dialog surface */}
      <div
        className="grid h-full grid-cols-1 gap-3 overflow-hidden border border-border bg-background p-3 shadow-sm sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:gap-4 sm:p-4"
        aria-hidden="true"
      >
        {/* Left — BufferPostPreview */}
        <div className="flex min-h-0 flex-col gap-2">
          <div className="relative min-h-0 flex-1 overflow-hidden border border-border bg-surface">
            <div className="relative flex h-full min-h-28 w-full items-center justify-center p-2 sm:min-h-0">
              <Image
                src={image.src}
                alt=""
                fill
                sizes="(max-width: 768px) 90vw, 280px"
                className="object-contain p-2"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 border border-border bg-hover px-1.5 py-0.5 text-[9px] font-medium text-foreground">
              <Plus className="size-2.5" strokeWidth={1.75} />
              Add image
            </span>
            <span className="inline-flex items-center gap-1 border border-border bg-hover px-1.5 py-0.5 text-[9px] font-medium text-foreground">
              <Trash2 className="size-2.5" strokeWidth={1.75} />
              Remove image
            </span>
          </div>
        </div>

        {/* Right — BufferPostDetails chrome */}
        <div className="flex min-h-0 flex-col gap-2 overflow-hidden sm:gap-2.5">
          {/* Channel picker + Drafts + Close */}
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {MOCK_CHANNELS.map((channel) => (
                <span
                  key={channel.id}
                  title={channel.service}
                  className="relative flex size-6 shrink-0 items-center justify-center border border-foreground bg-hover p-px text-foreground"
                >
                  <span className="flex size-[1.125rem] items-center justify-center rounded-full bg-hover text-[7px] font-semibold text-foreground">
                    {channel.name}
                  </span>
                  <span className="absolute -right-0.5 -bottom-0.5 flex size-2.5 items-center justify-center overflow-hidden border border-background bg-background">
                    <BufferServiceIcon
                      service={channel.service}
                      className="size-2"
                    />
                  </span>
                </span>
              ))}
              <span className="flex size-6 shrink-0 items-center justify-center border border-dashed border-border text-muted">
                <Plus className="size-2.5" strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="border border-border bg-hover px-1.5 py-0.5 text-[9px] font-medium text-foreground">
                Drafts
              </span>
              <span className="flex size-5 items-center justify-center border border-border bg-hover text-foreground">
                <X className="size-2.5" strokeWidth={2.5} />
              </span>
            </div>
          </div>

          {/* Caption — BufferPostCaption */}
          <div className="shrink-0 overflow-hidden rounded-2xl border border-border bg-background px-2.5 py-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {(
                [
                  { id: "post", label: "Post", selected: true, enabled: true },
                  { id: "reel", label: "Reel", selected: false, enabled: false },
                  {
                    id: "story",
                    label: "Story",
                    selected: false,
                    enabled: false,
                  },
                ] as const
              ).map((option) => (
                <span
                  key={option.id}
                  className={cn(
                    "inline-flex items-center gap-1 text-[9px] font-medium",
                    option.selected ? "text-foreground" : "text-muted",
                    !option.enabled && "cursor-not-allowed opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-2.5 shrink-0 items-center justify-center border text-[6px] leading-none",
                      option.selected
                        ? "border-accent bg-accent text-white"
                        : "border-border",
                    )}
                  >
                    {option.selected ? "✓" : ""}
                  </span>
                  {option.label}
                </span>
              ))}
            </div>

            <p className="mt-1.5 line-clamp-3 text-[9px] font-medium leading-snug text-foreground">
              {image.caption}
            </p>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5 text-muted">
                <Smile className="size-2.5" strokeWidth={1.75} />
                <Music className="size-2.5 opacity-50" strokeWidth={1.75} />
              </div>
              <span className="text-[9px] font-medium tabular-nums text-muted">
                {captionLength}/2,200
              </span>
            </div>
          </div>

          {/* First Comment + Collaborators + timing tabs */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <p className="w-20 shrink-0 text-[9px] font-medium text-foreground">
                First Comment
              </p>
              <span className="flex h-5 min-w-0 flex-1 items-center border border-border bg-background px-1.5 text-[9px] font-medium text-muted">
                Add First Comment
              </span>
            </div>
            <div className="flex items-center gap-2">
              <p className="w-20 shrink-0 text-[9px] font-medium text-foreground">
                Collaborators
              </p>
              <span className="flex h-5 min-w-0 flex-1 items-center border border-border bg-background px-1.5 text-[9px] font-medium text-muted">
                Add Collaborators
              </span>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-hover p-0.5">
              <span className="h-5 rounded-md bg-accent px-1.5 text-[9px] font-medium leading-5 text-white shadow-sm">
                Post now
              </span>
              <span className="h-5 rounded-md px-1.5 text-[9px] font-medium leading-5 text-muted">
                Schedule post
              </span>
            </div>
          </div>

          {/* Save as draft + Post now — right */}
          <div className="mt-auto flex justify-end gap-1.5">
            <span className="border border-border bg-hover px-1.5 py-0.5 text-[9px] font-medium text-foreground">
              Save as draft
            </span>
            <span className="inline-flex items-center gap-1 bg-emerald-600 px-1.5 py-0.5 text-[9px] font-medium text-white">
              Post now
              <Send className="size-2.5 shrink-0" aria-hidden />
            </span>
          </div>
        </div>
      </div>
    </LandingCompareContainer>
  );
}

export function LandingPublishMock() {
  const image = LANDING_ASSETS.flatLay[2];
  const channels = LANDING_ASSETS.publishChannels;

  return (
    <LandingProductStage label="Publish with Buffer">
      <div className="grid gap-0 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="border-b border-border p-4 md:border-r md:border-b-0">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
              Post preview
            </p>
            <span className="text-[11px] text-muted">Image post</span>
          </div>
          <div className="overflow-hidden border border-border bg-surface">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2">
              <BufferServiceIcon service="instagram" className="size-4" />
              <span className="text-xs font-medium text-foreground">
                yourstore
              </span>
            </div>
            <div className="relative aspect-square bg-hover">
              <Image
                src={image.resultSrc}
                alt={image.resultAlt}
                fill
                sizes="(max-width: 768px) 90vw, 320px"
                className="object-cover"
              />
            </div>
            <p className="p-3 text-sm leading-relaxed text-foreground">
              Soft neutrals for the week ahead. Shop the beanie while stock
              lasts.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-5 p-4 sm:p-5">
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
              Connected channels
            </p>
            <ul className="space-y-2">
              {channels.map((service) => (
                <li
                  key={service}
                  className="flex items-center justify-between border border-border bg-background px-3 py-2.5"
                >
                  <span className="inline-flex items-center gap-2 text-sm text-foreground">
                    <BufferServiceIcon service={service} className="size-4" />
                    <span className="capitalize">
                      {service === "x" ? "X" : service}
                    </span>
                  </span>
                  <span className="text-[11px] text-muted">Selected</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
              Timing
            </p>
            <div className="grid grid-cols-3 gap-2">
              <span className="bg-primary px-2 py-2 text-center text-xs font-semibold text-primary-foreground">
                Now
              </span>
              <span className="border border-border px-2 py-2 text-center text-xs font-medium text-foreground">
                Schedule
              </span>
              <span className="border border-border px-2 py-2 text-center text-xs font-medium text-muted">
                Draft
              </span>
            </div>
          </div>
        </div>
      </div>
    </LandingProductStage>
  );
}
