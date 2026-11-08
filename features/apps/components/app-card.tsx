import Link from "next/link";
import { AppThumbnail } from "@/features/apps/components/app-thumbnail";
import type { AppShowcaseCard } from "@/features/apps/showcase";

export function AppCard({ card }: { card: AppShowcaseCard }) {
  const isLive = card.status === "live";

  const content = (
    <div className="flex h-full flex-col overflow-hidden border border-border bg-surface transition-colors">
      <AppThumbnail card={card} className="w-full" />
      <div className="flex items-center justify-between gap-3 p-3 sm:p-4">
        <h3 className="min-w-0 text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {card.title}
        </h3>
        {isLive ? (
          <span
            aria-hidden
            className="shrink-0 text-lg leading-none text-foreground transition-transform duration-200 group-hover:translate-x-0.5"
          >
            →
          </span>
        ) : null}
      </div>
    </div>
  );

  if (!isLive) {
    return <div className="opacity-80">{content}</div>;
  }

  return (
    <Link
      href={card.href}
      className="group block h-full transition-colors hover:[&>div]:border-foreground/25"
    >
      {content}
    </Link>
  );
}
