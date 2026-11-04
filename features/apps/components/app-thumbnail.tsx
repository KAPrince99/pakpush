import { AppComingSoonBadge } from "@/features/apps/components/app-coming-soon-badge";
import type { AppCatalogItem } from "@/features/apps/constants";
import { cn } from "@/lib/utils";

export function AppThumbnail({
  app,
  className,
}: {
  app: AppCatalogItem;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-gradient-to-br",
        app.accentClassName,
        className,
      )}
    >
      {app.thumbnailSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={app.thumbnailSrc}
          alt={app.thumbnailAlt ?? ""}
          className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_55%)]" />
      )}
      {app.status !== "live" ? <AppComingSoonBadge /> : null}
    </div>
  );
}
