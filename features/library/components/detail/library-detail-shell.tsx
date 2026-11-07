import type { ReactNode } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryImage } from "@/features/library/components/library-image";
import { formatGenerationDate } from "@/features/library/utils";
import { cn } from "@/lib/utils";

export function LibraryDetailShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href={APP_ROUTES.library}
          className="mb-6 inline-flex items-center gap-1 text-sm text-foreground transition-colors"
        >
          <span aria-hidden="true">&larr;</span> Library
        </Link>
        {children}
      </div>
    </div>
  );
}

export function LibraryDetailHeading({
  eyebrow,
  title,
  createdAt,
}: {
  eyebrow: string;
  title: string;
  createdAt: string;
}) {
  const createdAtLabel = formatGenerationDate(createdAt);

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {eyebrow}
      </p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight">{title}</h1>
      {createdAtLabel ? (
        <p className="mt-1 text-sm text-muted">Generated {createdAtLabel}</p>
      ) : null}
    </div>
  );
}

export function LibraryDetailFrame({
  aspectClassName = "aspect-[3/4]",
  image,
  imageAlt,
  imageOverlay,
  children,
}: {
  aspectClassName?: string;
  image: string | null;
  imageAlt: string;
  imageOverlay?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-border bg-hover",
          aspectClassName,
        )}
      >
        {image ? (
          <LibraryImage
            src={image}
            alt={imageAlt}
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
        {imageOverlay}
      </div>
      <aside className="flex flex-col gap-6">{children}</aside>
    </div>
  );
}
