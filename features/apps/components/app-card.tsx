import Link from "next/link";
import { AppThumbnail } from "@/features/apps/components/app-thumbnail";
import type { AppCatalogItem } from "@/features/apps/constants";

export function AppCard({ app }: { app: AppCatalogItem }) {
  const isLive = app.status === "live";

  const content = (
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
    return <div className="opacity-80">{content}</div>;
  }

  return (
    <Link
      href={app.href}
      className="group block rounded-2xl transition-colors hover:[&>div]:border-foreground/25"
    >
      {content}
    </Link>
  );
}
