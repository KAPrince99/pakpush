"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { CampaignDetailContent } from "@/features/library/components/detail/library-campaign-detail";
import { LibraryDetailShell } from "@/features/library/components/detail/library-detail-shell";
import { FlatLayDetailContent } from "@/features/library/components/detail/library-flat-lay-detail";
import { ImageReferenceDetailContent } from "@/features/library/components/detail/library-image-reference-detail";
import { ModelDetailContent } from "@/features/library/components/detail/library-model-detail";
import { OnModelDetailContent } from "@/features/library/components/detail/library-on-model-detail";
import { ReferenceDetailContent } from "@/features/library/components/detail/library-reference-detail";
import { TryOnDetailContent } from "@/features/library/components/detail/library-try-on-detail";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";
import { useLibraryItem } from "@/hooks/library/use-library-item";

type LibraryGenerationDetailProps = {
  kind: LibraryItemKind;
  generationId: string;
  initialItem?: LibraryItem;
};

function LibraryItemDetailContent({ item }: { item: LibraryItem }) {
  if (item.kind === "model") {
    return (
      <ModelDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
      />
    );
  }

  if (item.kind === "reference") {
    return (
      <ReferenceDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
      />
    );
  }

  if (item.kind === "campaign") {
    return (
      <CampaignDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
      />
    );
  }

  if (item.kind === "image-reference") {
    return (
      <ImageReferenceDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
      />
    );
  }

  if (item.kind === "on-model") {
    return (
      <OnModelDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
      />
    );
  }

  if (item.kind === "flat-lay") {
    return (
      <FlatLayDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
      />
    );
  }

  return (
    <TryOnDetailContent
      generation={item.generation}
      createdAt={item.createdAt}
    />
  );
}

export function LibraryGenerationDetail({
  kind,
  generationId,
  initialItem,
}: LibraryGenerationDetailProps) {
  const {
    data: item,
    isLoading,
    isError,
  } = useLibraryItem(kind, generationId, initialItem);

  if (isLoading) {
    return (
      <LibraryDetailShell>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="aspect-[3/4] w-full animate-pulse rounded-2xl bg-hover" />
          <div className="space-y-4">
            <div className="h-6 w-2/3 animate-pulse rounded bg-hover" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-hover" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-hover" />
          </div>
        </div>
      </LibraryDetailShell>
    );
  }

  if (isError || !item) {
    return (
      <LibraryDetailShell>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-hover px-6 py-16 text-center">
          <p className="text-sm text-muted">
            This generation could not be found.
          </p>
          <Link href={APP_ROUTES.library} className="mt-4">
            <Button variant="secondary">Back to Library</Button>
          </Link>
        </div>
      </LibraryDetailShell>
    );
  }

  return (
    <LibraryDetailShell>
      <LibraryItemDetailContent item={item} />
    </LibraryDetailShell>
  );
}
