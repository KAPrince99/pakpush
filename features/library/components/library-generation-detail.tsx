"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryDetailShell } from "@/features/library/components/detail/library-detail-shell";
import { LibraryDetailSkeleton } from "@/features/library/components/detail/library-detail-skeleton";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";
import { useLibraryItem } from "@/hooks/library/use-library-item";

type LibraryGenerationDetailProps = {
  kind: LibraryItemKind;
  generationId: string;
  initialItem?: LibraryItem;
};

const detailLoading = () => <LibraryDetailSkeleton />;

const ModelDetailContent = dynamic(
  () =>
    import("@/features/library/components/detail/library-model-detail").then(
      (mod) => mod.ModelDetailContent,
    ),
  { loading: detailLoading },
);

const ReferenceDetailContent = dynamic(
  () =>
    import("@/features/library/components/detail/library-reference-detail").then(
      (mod) => mod.ReferenceDetailContent,
    ),
  { loading: detailLoading },
);

const CampaignDetailContent = dynamic(
  () =>
    import("@/features/library/components/detail/library-campaign-detail").then(
      (mod) => mod.CampaignDetailContent,
    ),
  { loading: detailLoading },
);

const ImageReferenceDetailContent = dynamic(
  () =>
    import(
      "@/features/library/components/detail/library-image-reference-detail"
    ).then((mod) => mod.ImageReferenceDetailContent),
  { loading: detailLoading },
);

const OnModelDetailContent = dynamic(
  () =>
    import("@/features/library/components/detail/library-on-model-detail").then(
      (mod) => mod.OnModelDetailContent,
    ),
  { loading: detailLoading },
);

const FlatLayDetailContent = dynamic(
  () =>
    import("@/features/library/components/detail/library-flat-lay-detail").then(
      (mod) => mod.FlatLayDetailContent,
    ),
  { loading: detailLoading },
);

const TryOnDetailContent = dynamic(
  () =>
    import("@/features/library/components/detail/library-try-on-detail").then(
      (mod) => mod.TryOnDetailContent,
    ),
  { loading: detailLoading },
);

const VirtualTryOnDetailContent = dynamic(
  () =>
    import(
      "@/features/library/components/detail/library-virtual-try-on-detail"
    ).then((mod) => mod.VirtualTryOnDetailContent),
  { loading: detailLoading },
);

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
        projectName={item.projectName}
      />
    );
  }

  if (item.kind === "on-model") {
    return (
      <OnModelDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
        projectName={item.projectName}
      />
    );
  }

  if (item.kind === "flat-lay") {
    return (
      <FlatLayDetailContent
        generation={item.generation}
        createdAt={item.createdAt}
        projectName={item.projectName}
      />
    );
  }

  if (item.virtualTryOn) {
    return (
      <VirtualTryOnDetailContent
        generation={item.generation}
        virtualTryOn={item.virtualTryOn}
        createdAt={item.createdAt}
        projectName={item.projectName}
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
        <LibraryDetailSkeleton />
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
