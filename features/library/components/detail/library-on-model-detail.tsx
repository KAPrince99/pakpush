"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { ON_MODEL_LAB_LABEL } from "@/features/on-model/constants";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import { LibraryGarmentAssets } from "@/features/library/components/detail/library-garment-assets";
import { LibraryProjectGallery } from "@/features/library/components/detail/library-project-gallery";
import {
  LibraryDetailFrame,
  LibraryDetailHeading,
} from "@/features/library/components/detail/library-detail-shell";
import {
  buildDownloadFilename,
  getOptionalGenerationModelImage,
  getOptionalGenerationModelName,
} from "@/features/library/utils";
import { useDeleteOnModelGeneration } from "@/hooks/on-model-generations/use-delete-on-model-generation";
import { useOpenOnModel } from "@/hooks/on-model-generations/use-open-on-model";
import { cn } from "@/lib/utils";
import type { OnModelGenerationView } from "@/types/on-model-generation";

export function OnModelDetailContent({
  generation,
  createdAt,
  projectName,
}: {
  generation: OnModelGenerationView;
  createdAt: string;
  projectName?: string;
}) {
  const router = useRouter();
  const deleteOnModelGeneration = useDeleteOnModelGeneration();
  const { openOnModel, isPreparing, error } = useOpenOnModel();
  const [shownView, setShownView] = useState<"front" | "back">("front");
  const [title, setTitle] = useState(
    () => projectName?.trim() || ON_MODEL_LAB_LABEL,
  );
  const modelName = getOptionalGenerationModelName(generation);
  const modelImage = getOptionalGenerationModelImage(generation);
  const outputUrl = generation.outputUrl;
  const outputBackUrl = generation.outputBackUrl;
  const shownUrl =
    shownView === "back" && outputBackUrl ? outputBackUrl : outputUrl;
  const postImageUrls = [outputUrl, outputBackUrl].filter(
    (url): url is string => Boolean(url),
  );

  return (
    <>
    <LibraryDetailFrame
      aspectClassName="aspect-square"
      image={shownUrl}
      imageAlt={
        shownView === "back"
          ? "Generated on-model photo from behind"
          : "Generated on-model photo"
      }
      imageOverlay={
        outputUrl && outputBackUrl ? (
          <div
            role="radiogroup"
            aria-label="Photo to view"
            className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2"
          >
            {(
              [
                ["front", "Front"],
                ["back", "Back"],
              ] as const
            ).map(([id, label]) => {
              const selected = shownView === id;

              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setShownView(id)}
                  className={cn(
                    "h-9 cursor-pointer border px-4 text-sm font-medium",
                    selected
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-foreground hover:bg-hover",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ) : null
      }
    >
      <LibraryDetailHeading
        eyebrow={ON_MODEL_LAB_LABEL}
        title={title}
        createdAt={createdAt}
        projectId={generation.projectId}
        onTitleChange={setTitle}
      />
      <div className="space-y-4">
        {modelName ? (
          <LibraryAssetRow
            src={modelImage}
            label="Model"
            name={modelName}
            detail={
              generation.modelSource === "upload"
                ? "Uploaded model"
                : "Preset model"
            }
          />
        ) : null}
        <LibraryGarmentAssets
          topFrontUrl={generation.topFrontUrl}
          topBackUrl={generation.topBackUrl}
          bottomFrontUrl={generation.bottomFrontUrl}
          bottomBackUrl={generation.bottomBackUrl}
        />
      </div>
      <LibraryDetailActions
        open={{
          label: `Open ${ON_MODEL_LAB_LABEL}`,
          onOpen: () => {
            void openOnModel(generation);
          },
          isPreparing,
          error,
        }}
        downloadUrl={shownUrl}
        downloadFilename={
          shownUrl
            ? buildDownloadFilename(
                shownView === "back" ? "on-model-back" : "on-model",
                shownUrl,
              )
            : ""
        }
        postImageUrls={postImageUrls}
        isDeleting={deleteOnModelGeneration.isPending}
        isDeleteError={deleteOnModelGeneration.isError}
        onCancelDelete={() => deleteOnModelGeneration.reset()}
        onConfirmDelete={() => {
          deleteOnModelGeneration.mutate(generation.id, {
            onSuccess: () => {
              router.push(APP_ROUTES.library);
            },
          });
        }}
      />
    </LibraryDetailFrame>
    <LibraryProjectGallery
      kind="on-model"
      projectId={generation.projectId}
      activeGenerationId={generation.id}
    />
    </>
  );
}
