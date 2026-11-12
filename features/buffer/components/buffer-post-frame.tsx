import { cn } from "@/lib/utils";

export function BufferPostFrame({
  children,
  customiseActive = false,
  previewActive = false,
}: {
  children: React.ReactNode;
  customiseActive?: boolean;
  previewActive?: boolean;
}) {
  return (
    <div className="buffer-post-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/40 p-4 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-post-title"
        className={cn(
          "buffer-post-frame-in grid h-[min(80vh,calc(100dvh-2rem))] w-full grid-rows-[minmax(0,auto)] gap-6 overflow-hidden rounded-lg p-5 shadow-lg sm:h-[min(80vh,calc(100dvh-3rem))] sm:w-[80vw] sm:grid-cols-[minmax(16rem,0.85fr)_minmax(0,1.15fr)] sm:grid-rows-[minmax(0,1fr)] sm:p-6",
          previewActive
            ? "bg-[color-mix(in_srgb,var(--warning)_42%,var(--background))]"
            : "bg-background",
          customiseActive
            ? "buffer-post-frame-customise border-2 border-orange-500"
            : "border border-border",
        )}
      >
        <h2 id="buffer-post-title" className="sr-only">
          Post to Buffer
        </h2>
        {children}
      </div>
    </div>
  );
}
