import { cn } from "@/lib/utils";

export function BufferPostFrame({
  children,
  customiseActive = false,
}: {
  children: React.ReactNode;
  customiseActive?: boolean;
}) {
  return (
    <div className="buffer-post-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-post-title"
        className={cn(
          "buffer-post-frame-in grid max-h-[calc(100vh-2rem)] w-full max-w-6xl grid-rows-[minmax(0,auto)] gap-6 overflow-y-auto bg-background p-5 shadow-lg sm:grid-cols-[minmax(16rem,0.85fr)_minmax(0,1.15fr)] sm:grid-rows-[minmax(0,1fr)] sm:overflow-hidden sm:p-6",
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
