import { cn } from "@/lib/utils";

export function BufferPostFrame({
  children,
  customiseActive = false,
}: {
  children: React.ReactNode;
  customiseActive?: boolean;
}) {
  return (
    <div className="buffer-post-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-post-title"
        className={cn(
          "buffer-post-frame-in grid h-[calc(100vh-1rem)] w-[calc(100vw-1rem)] max-w-none grid-rows-[minmax(0,auto)] gap-6 overflow-hidden rounded-none bg-background p-5 shadow-lg sm:h-[calc(100vh-1.5rem)] sm:w-[calc(100vw-1.5rem)] sm:grid-cols-[minmax(16rem,0.85fr)_minmax(0,1.15fr)] sm:grid-rows-[minmax(0,1fr)] sm:p-6",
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
