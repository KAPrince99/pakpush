export default function ShellLoading() {
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 space-y-2">
          <div className="h-8 w-40 animate-pulse rounded bg-hover" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded bg-hover" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              className="h-36 animate-pulse rounded-2xl border border-border bg-hover"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
