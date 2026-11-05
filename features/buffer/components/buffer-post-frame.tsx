export function BufferPostFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-post-title"
        className="grid max-h-[calc(100vh-2rem)] w-full max-w-4xl grid-rows-[minmax(0,auto)] gap-6 overflow-y-auto border border-border bg-background p-5 shadow-lg sm:grid-cols-[minmax(16rem,0.85fr)_minmax(0,1.15fr)] sm:grid-rows-[minmax(0,1fr)] sm:overflow-hidden sm:p-6"
      >
        <h2 id="buffer-post-title" className="sr-only">
          Post to Buffer
        </h2>
        {children}
      </div>
    </div>
  );
}
