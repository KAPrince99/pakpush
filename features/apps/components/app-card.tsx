import Link from "next/link";
import { AppNewTag } from "@/features/apps/components/app-new-tag";
import type { AppCatalogItem } from "@/features/apps/constants";
import { cn } from "@/lib/utils";

type AppCardProps = {
  app: AppCatalogItem;
  variant?: "featured" | "tool";
};

function AppThumbnail({
  app,
  className,
  fit = "cover",
}: {
  app: AppCatalogItem;
  className?: string;
  fit?: "cover" | "contain";
}) {
  const showComingSoon = app.status !== "live";

  if (fit === "contain" && app.thumbnailSrc) {
    return (
      <div className={cn("relative overflow-hidden bg-hover", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={app.thumbnailSrc}
          alt={app.thumbnailAlt ?? ""}
          className="mx-auto block h-auto w-full max-h-[420px] object-contain transition-transform duration-500 group-hover:scale-[1.01] sm:max-h-[480px]"
        />
        {showComingSoon ? (
          <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
            Coming soon
          </span>
        ) : null}
      </div>
    );
  }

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
      {showComingSoon ? (
        <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
          Coming soon
        </span>
      ) : null}
    </div>
  );
}

export function AppCard({ app, variant = "tool" }: AppCardProps) {
  const isLive = app.status === "live";

  if (variant === "featured") {
    const content = (
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface">
        <AppThumbnail app={app} fit="contain" className="w-full" />
        <div className="flex flex-1 flex-col gap-3 border-t border-border p-5 sm:p-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="min-w-0 truncate text-xl font-semibold tracking-tight text-foreground">
                {app.title}
              </h2>
              {app.isNew ? <AppNewTag /> : null}
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {app.description}
            </p>
          </div>
          {isLive ? (
            <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition group-hover:opacity-90">
              Try now
              <span aria-hidden>→</span>
            </span>
          ) : (
            <span className="mt-auto inline-flex w-fit rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-muted">
              Coming soon
            </span>
          )}
        </div>
      </div>
    );

    if (!isLive) {
      return <div className="opacity-90">{content}</div>;
    }

    return (
      <Link href={app.href} className="group block h-full">
        {content}
      </Link>
    );
  }

  const toolContent = (
    <div className="flex gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors sm:p-5 lg:gap-5 lg:p-6">
      <AppThumbnail
        app={app}
        className="h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24 lg:h-32 lg:w-32"
      />
      <div className="min-w-0 flex-1 space-y-1.5 self-center lg:space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground lg:text-lg">
            {app.title}
          </h2>
          {app.isNew ? <AppNewTag /> : null}
        </div>
        <p className="text-sm leading-relaxed text-muted">{app.description}</p>
        {isLive ? (
          <p className="mt-2 inline-flex w-fit items-center gap-1.5 border border-foreground px-3 py-1.5 text-sm font-medium text-foreground transition-colors group-hover:border-link group-hover:text-link">
            Try Now
            <span
              aria-hidden
              className="inline-block -rotate-45 transition-transform duration-200 group-hover:rotate-0"
            >
              →
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );

  if (!isLive) {
    return <div className="opacity-80">{toolContent}</div>;
  }

  return (
    <Link
      href={app.href}
      className="group block rounded-2xl transition-colors hover:[&>div]:border-foreground/25"
    >
      {toolContent}
    </Link>
  );
}
