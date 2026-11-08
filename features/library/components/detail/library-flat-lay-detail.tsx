"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_LAB_LABEL } from "@/features/flat-lay/constants";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import { LibraryProductAssets } from "@/features/library/components/detail/library-product-assets";
import { LibraryProjectGallery } from "@/features/library/components/detail/library-project-gallery";
import {
  LibraryDetailFrame,
  LibraryDetailHeading,
} from "@/features/library/components/detail/library-detail-shell";
import { buildDownloadFilename } from "@/features/library/utils";
import { useDeleteFlatLayGeneration } from "@/hooks/flat-lay-generations/use-delete-flat-lay-generation";
import { useFlatLayGenerationsByBatch } from "@/hooks/flat-lay-generations/use-flat-lay-generations-by-batch";
import { useOpenFlatLay } from "@/hooks/flat-lay-generations/use-open-flat-lay";
import { cn } from "@/lib/utils";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

function productUrlsFromSiblings(
  generation: FlatLayGenerationView,
  siblings: FlatLayGenerationView[],
): string[] {
  if (siblings.length > 1) {
    const urls: string[] = [];
    for (const sibling of siblings) {
      const fromSibling =
        sibling.productImageUrls && sibling.productImageUrls.length > 0
          ? sibling.productImageUrls
          : [sibling.topFrontUrl].filter((url): url is string => Boolean(url));
      for (const url of fromSibling) {
        if (!urls.includes(url)) {
          urls.push(url);
        }
      }
    }
    return urls;
  }

  if (generation.productImageUrls && generation.productImageUrls.length > 0) {
    return generation.productImageUrls;
  }

  return [generation.topFrontUrl, generation.bottomFrontUrl].filter(
    (url): url is string => Boolean(url),
  );
}

export function FlatLayDetailContent({
  generation,
  createdAt,
  projectName,
}: {
  generation: FlatLayGenerationView;
  createdAt: string;
  projectName?: string;
}) {
  const router = useRouter();
  const deleteFlatLayGeneration = useDeleteFlatLayGeneration();
  const { openFlatLay, isPreparing, error } = useOpenFlatLay();
  const batchQuery = useFlatLayGenerationsByBatch(generation.batchId);
  const [selectedSiblingId, setSelectedSiblingId] = useState(generation.id);
  const [title, setTitle] = useState(
    () => projectName?.trim() || FLAT_LAY_LAB_LABEL,
  );

  const siblings = useMemo(() => {
    if (!generation.batchId) {
      return [generation];
    }

    const fromQuery = batchQuery.data;
    if (fromQuery && fromQuery.length > 0) {
      return fromQuery;
    }

    return [generation];
  }, [batchQuery.data, generation]);

  const selectedSibling =
    siblings.find((sibling) => sibling.id === selectedSiblingId) ??
    siblings[0] ??
    generation;

  const outputUrl = selectedSibling.outputUrl;
  const showSiblingPicker =
    generation.outputMode === "separate" && siblings.length > 1;
  const productUrls = productUrlsFromSiblings(generation, siblings);

  return (
    <>
      <LibraryDetailFrame
        aspectClassName="aspect-[4/5]"
        image={outputUrl}
        imageAlt="Generated product photo"
        imageOverlay={
          showSiblingPicker ? (
            <div
              role="radiogroup"
              aria-label="Packshot to view"
              className="absolute bottom-4 left-1/2 flex max-w-[90%] -translate-x-1/2 gap-2 overflow-x-auto"
            >
              {siblings.map((sibling, index) => {
                const selected = selectedSibling.id === sibling.id;

                return (
                  <button
                    key={sibling.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!sibling.outputUrl}
                    onClick={() => setSelectedSiblingId(sibling.id)}
                    className={cn(
                      "h-9 shrink-0 cursor-pointer border px-3 text-sm font-medium",
                      selected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-surface text-foreground hover:bg-hover",
                      !sibling.outputUrl && "cursor-not-allowed opacity-50",
                    )}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          ) : null
        }
      >
        <LibraryDetailHeading
          eyebrow={FLAT_LAY_LAB_LABEL}
          title={title}
          createdAt={createdAt}
          projectId={generation.projectId}
          onTitleChange={setTitle}
        />
        <div className="space-y-4">
          <LibraryProductAssets productImageUrls={productUrls} />
        </div>
        <LibraryDetailActions
          open={{
            label: `Open ${FLAT_LAY_LAB_LABEL}`,
            onOpen: () => {
              void openFlatLay(generation);
            },
            isPreparing,
            error,
          }}
          downloadUrl={outputUrl}
          downloadFilename={
            outputUrl ? buildDownloadFilename("flat-lay", outputUrl) : ""
          }
          postImageUrls={
            siblings
              .map((sibling) => sibling.outputUrl)
              .filter((url): url is string => Boolean(url))
          }
          isDeleting={deleteFlatLayGeneration.isPending}
          isDeleteError={deleteFlatLayGeneration.isError}
          onCancelDelete={() => deleteFlatLayGeneration.reset()}
          onConfirmDelete={() => {
            deleteFlatLayGeneration.mutate(generation.id, {
              onSuccess: () => {
                router.push(APP_ROUTES.library);
              },
            });
          }}
        />
      </LibraryDetailFrame>
      <LibraryProjectGallery
        kind="flat-lay"
        projectId={generation.projectId}
        activeGenerationId={generation.id}
      />
    </>
  );
}
