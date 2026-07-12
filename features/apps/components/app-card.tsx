import Link from "next/link";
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
      <div
        className={cn(
          "relative overflow-hidden bg-zinc-100 dark:bg-zinc-900",
          className,
        )}
      >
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
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <AppThumbnail app={app} fit="contain" className="w-full" />
        <div className="flex flex-1 flex-col gap-3 border-t border-zinc-100 p-5 dark:border-zinc-800 sm:p-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {app.title}
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {app.description}
            </p>
          </div>
          {isLive ? (
            <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-lg bg-[var(--landing-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-[#d45303]">
              Try now
              <span aria-hidden>→</span>
            </span>
          ) : (
            <span className="mt-auto inline-flex w-fit rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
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
    <div className="flex gap-4 rounded-2xl border border-zinc-200 bg-white p-4 transition-colors dark:border-zinc-800 dark:bg-zinc-950 sm:p-5">
      <AppThumbnail
        app={app}
        className="h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24"
      />
      <div className="min-w-0 flex-1 space-y-1.5 self-center">
        <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {app.title}
        </h2>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {app.description}
        </p>
        {isLive ? (
          <p className="pt-1 text-sm font-medium text-[var(--landing-accent)]">
            Open studio →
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
      className="group block rounded-2xl transition-colors hover:[&>div]:border-zinc-400 dark:hover:[&>div]:border-zinc-600"
    >
      {toolContent}
    </Link>
  );
}
