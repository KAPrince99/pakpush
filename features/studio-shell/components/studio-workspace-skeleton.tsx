/**
 * Mirrors StudioShell + StudioToolbar (no view tabs) + empty session/editor chrome
 * so the loading state matches the real studio layout item-by-item.
 */

function StudioToolbarSkeleton() {
  return (
    <div className="shrink-0 border-b border-border bg-background/80 px-4 py-4 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        {/* StudioProjectHeading */}
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-2">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center">
              <div className="h-5 w-5 animate-pulse rounded bg-hover" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="h-5 w-24 animate-pulse rounded bg-hover" />
                <div className="h-4 w-4 shrink-0 animate-pulse rounded-full bg-hover" />
              </div>
              <div className="mt-0.5 flex min-w-0 items-center gap-2">
                <div className="h-5 w-36 max-w-full animate-pulse rounded bg-hover" />
                <div className="h-4 w-4 shrink-0 animate-pulse rounded bg-hover" />
              </div>
            </div>
          </div>
        </div>

        {/* NewProject + PostToSocials + Download */}
        <div className="flex items-center justify-end gap-2">
          <div className="h-10 w-32 animate-pulse rounded-lg bg-hover" />
          <div className="h-10 w-28 animate-pulse rounded-lg bg-hover" />
          <div className="h-10 w-10 animate-pulse rounded-lg bg-hover" />
        </div>
      </div>
    </div>
  );
}

function StudioSelectionCardSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-surface px-4 py-2 shadow-sm">
      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-hover">
        <div className="absolute inset-0 animate-pulse bg-hover" />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5 text-left">
        <div className="h-3 w-16 animate-pulse rounded bg-hover" />
        <div className="h-4 w-28 max-w-full animate-pulse rounded bg-hover" />
        <div className="h-3 w-20 animate-pulse rounded bg-hover" />
      </div>
      <div className="h-8 w-14 shrink-0 animate-pulse rounded-lg bg-hover" />
    </div>
  );
}

function StudioSessionColumnSkeleton() {
  return (
    <div className="space-y-3 p-4 sm:p-5">
      <div className="h-5 w-48 animate-pulse rounded bg-hover" />
      <StudioSelectionCardSkeleton />
      <StudioSelectionCardSkeleton />
    </div>
  );
}

function StudioResultCanvasSkeleton() {
  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col bg-background">
      <div className="relative min-h-0 w-full flex-1">
        <div className="flex h-full w-full items-center justify-center px-6 text-center">
          <div className="h-5 w-40 animate-pulse rounded bg-hover" />
        </div>
      </div>
    </div>
  );
}

function StudioEditorSkeleton() {
  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div className="h-7 w-20 animate-pulse rounded bg-hover" />
      </div>
      <div
        data-studio-editor-scroll
        className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-5"
      >
        <div className="space-y-4">
          <div className="h-12 w-full animate-pulse rounded-xl border border-border bg-hover" />
          <div className="h-12 w-full animate-pulse rounded-xl border border-border bg-hover" />
          <div className="h-12 w-full animate-pulse rounded-xl border border-border bg-hover" />
          <div className="min-h-40 w-full animate-pulse rounded-2xl border border-border bg-hover" />
        </div>
      </div>
      <div className="flex w-full shrink-0 items-center justify-end gap-3 border-t border-border p-4 sm:p-5">
        <div className="h-10 min-w-40 animate-pulse bg-hover" />
      </div>
    </>
  );
}

/** Shared placeholder while a heavy studio workspace JS chunk loads. */
export function StudioWorkspaceSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy="true">
      <StudioToolbarSkeleton />
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)_minmax(24rem,30rem)]">
        <aside
          aria-label="Items selected and uploaded"
          className="min-h-0 overflow-y-auto overscroll-y-contain border-b border-border lg:border-r lg:border-b-0"
        >
          <StudioSessionColumnSkeleton />
        </aside>
        <main className="flex min-h-0 min-w-0 flex-col">
          <StudioResultCanvasSkeleton />
        </main>
        <aside
          aria-label="Editor"
          className="flex min-h-0 flex-col border-t border-border bg-surface lg:border-t-0 lg:border-l"
        >
          <StudioEditorSkeleton />
        </aside>
      </div>
    </div>
  );
}
