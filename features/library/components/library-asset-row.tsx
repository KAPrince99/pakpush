import { AppImage } from "@/components/ui/app-image";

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
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-hover">
        {src ? (
          <AppImage
            src={src}
            alt={name}
            fill
            sizes="64px"
            className="object-contain p-1"
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-foreground">
          {name}
        </p>
        {detail ? (
          <p className="text-xs text-muted">{detail}</p>
        ) : null}
      </div>
    </div>
  );
}
