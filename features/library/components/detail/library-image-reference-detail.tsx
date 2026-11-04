"use client";

import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { IMAGE_REFERENCE_LAB_LABEL } from "@/features/image-reference/constants";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import { LibraryGarmentAssets } from "@/features/library/components/detail/library-garment-assets";
import {
  LibraryDetailFrame,
  LibraryDetailHeading,
} from "@/features/library/components/detail/library-detail-shell";
import {
  buildDownloadFilename,
  getOptionalGenerationModelImage,
  getOptionalGenerationModelName,
} from "@/features/library/utils";
import { useDeleteImageReferenceGeneration } from "@/hooks/image-reference-generations/use-delete-image-reference-generation";
import { useOpenImageReference } from "@/hooks/image-reference-generations/use-open-image-reference";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export function ImageReferenceDetailContent({
  generation,
  createdAt,
}: {
  generation: ImageReferenceGenerationView;
  createdAt: string;
}) {
  const router = useRouter();
  const deleteImageReferenceGeneration = useDeleteImageReferenceGeneration();
  const { openImageReference, isPreparing, error } = useOpenImageReference();
  const modelName = getOptionalGenerationModelName(generation);
  const modelImage = getOptionalGenerationModelImage(generation);
  const outputUrl = generation.outputUrl;

  return (
    <LibraryDetailFrame image={outputUrl} imageAlt="Generated image reference">
      <LibraryDetailHeading
        eyebrow={IMAGE_REFERENCE_LAB_LABEL}
        title={IMAGE_REFERENCE_LAB_LABEL}
        createdAt={createdAt}
      />
      <div className="space-y-4">
        <LibraryAssetRow
          src={generation.referenceImageUrl}
          label="Photo"
          name="Reference photo"
        />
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
          label: `Open ${IMAGE_REFERENCE_LAB_LABEL}`,
          onOpen: () => {
            void openImageReference(generation);
          },
          isPreparing,
          error,
        }}
        downloadUrl={outputUrl}
        downloadFilename={
          outputUrl ? buildDownloadFilename("image-reference", outputUrl) : ""
        }
        isDeleting={deleteImageReferenceGeneration.isPending}
        isDeleteError={deleteImageReferenceGeneration.isError}
        onCancelDelete={() => deleteImageReferenceGeneration.reset()}
        onConfirmDelete={() => {
          deleteImageReferenceGeneration.mutate(generation.id, {
            onSuccess: () => {
              router.push(APP_ROUTES.library);
            },
          });
        }}
      />
    </LibraryDetailFrame>
  );
}
