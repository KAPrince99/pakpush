"use client";

import Link from "next/link";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryImage } from "@/features/library/components/library-image";
import { formatGenerationDate } from "@/features/library/utils";
import { useLibraryProjectGenerations } from "@/hooks/library/use-library-project-generations";
import type { LibraryItemKind } from "@/features/library/types";
import { cn } from "@/lib/utils";

export function LibraryProjectGallery({
  kind,
  projectId,
  activeGenerationId,
}: {
  kind: Extract<
    LibraryItemKind,
    "flat-lay" | "on-model" | "image-reference" | "try-on"
  >;
  projectId: string | null | undefined;
  activeGenerationId: string;
}) {
  const { data: generations, isLoading, isError } =
    useLibraryProjectGenerations(kind, projectId);

  if (!projectId) {
    return null;
  }

  if (isLoading) {
    return (
      <section className="mt-10 space-y-3" aria-busy="true">
        <h2 className="text-sm font-medium text-foreground">Generations</h2>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              className="h-28 w-20 shrink-0 animate-pulse rounded-lg bg-hover"
            />
          ))}
        </div>
      </section>
    );
  }

  if (isError || !generations || generations.length <= 1) {
    return null;
  }

  return (
    <section className="mt-10 space-y-3">
      <div>
        <h2 className="text-sm font-medium text-foreground">Generations</h2>
        <p className="mt-0.5 text-xs text-muted">
          Newest first — select a run to open it.
        </p>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {generations.map((item, index) => {
          const active = item.id === activeGenerationId;
          const href = `${APP_ROUTES.library}/${kind}/${item.id}`;
          const createdLabel = formatGenerationDate(item.createdAt);

          return (
            <Link
              key={item.id}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative w-20 shrink-0 overflow-hidden rounded-lg border bg-hover transition-colors",
                active
                  ? "border-foreground"
                  : "border-border hover:border-foreground/50",
              )}
            >
              <div className="relative aspect-[3/4] w-full">
                <LibraryImage
                  src={item.outputUrl}
                  alt={`Generation ${index + 1}`}
                  eager={index < 4}
                  className="object-cover"
                />
              </div>
              <div className="border-t border-border px-1.5 py-1">
                <p className="truncate text-[10px] font-medium text-foreground">
                  {index === 0 ? "Latest" : `Run ${generations.length - index}`}
                </p>
                {createdLabel ? (
                  <p className="truncate text-[10px] text-muted">
                    {createdLabel}
                  </p>
                ) : null}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
