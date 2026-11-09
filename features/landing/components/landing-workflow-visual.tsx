import Image from "next/image";
import { BufferServiceIcon } from "@/features/buffer/components/buffer-service-icon";
import { LANDING_ASSETS } from "@/features/landing/constants";

/** Single product screen for the hero — one composition, not a card grid. */
export function LandingWorkflowVisual() {
  const { workflow, publishChannels } = LANDING_ASSETS;

  return (
    <div className="overflow-hidden border border-border bg-surface">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
        <span className="text-xs font-medium text-foreground">pakpush</span>
        <span className="text-xs text-muted">/</span>
        <span className="text-xs text-muted">Studio</span>
        <span className="text-xs text-muted">/</span>
        <span className="text-xs text-muted">Publish</span>
      </div>

      <div className="grid min-h-[20rem] sm:min-h-[24rem] lg:min-h-[28rem] lg:grid-cols-[4.5rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-border bg-background/60 p-3 lg:block">
          <div className="flex flex-col gap-3">
            <span className="size-8 bg-hover" aria-hidden />
            <span className="size-8 bg-hover" aria-hidden />
            <span className="size-8 bg-hover" aria-hidden />
          </div>
        </aside>

        <div className="grid min-h-0 md:grid-cols-[1.1fr_0.9fr]">
          <div className="relative min-h-[16rem] border-b border-border md:min-h-0 md:border-r md:border-b-0">
            <Image
              src={workflow.generated.src}
              alt={workflow.generated.alt}
              fill
              sizes="(max-width: 768px) 100vw, 55vw"
              className="object-cover"
              priority
            />
            <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-background/92 px-2.5 py-1.5">
              <div className="relative size-8 overflow-hidden">
                <Image
                  src={workflow.input.src}
                  alt=""
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </div>
              <div className="text-left">
                <p className="text-[10px] tracking-wide text-muted uppercase">
                  From product photo
                </p>
                <p className="text-xs font-medium text-foreground">
                  Professional imagery
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col bg-background">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <BufferServiceIcon service="instagram" className="size-4" />
              <span className="text-sm font-medium text-foreground">
                yourstore
              </span>
            </div>
            <div className="relative aspect-[4/5] max-h-[14rem] w-full bg-hover sm:max-h-[18rem] lg:max-h-none lg:flex-1">
              <Image
                src={workflow.post.src}
                alt={workflow.post.alt}
                fill
                sizes="(max-width: 768px) 100vw, 35vw"
                className="object-cover"
              />
            </div>
            <div className="space-y-3 border-t border-border p-4">
              <p className="line-clamp-2 text-sm leading-relaxed text-foreground">
                {workflow.post.caption}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {publishChannels.map((service) => (
                  <BufferServiceIcon
                    key={service}
                    service={service}
                    className="size-4"
                  />
                ))}
                <span className="ml-auto bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                  Post now
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
