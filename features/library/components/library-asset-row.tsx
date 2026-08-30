export function LibraryAssetRow({
  src,
  label,
  name,
  detail,
}: {
  src: string | null;
  label: string;
  name: string;
  detail?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={name} className="h-full w-full object-contain p-1" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {name}
        </p>
        {detail ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{detail}</p>
        ) : null}
      </div>
    </div>
  );
}
