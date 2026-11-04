"use client";

import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import {
  LibraryDetailFrame,
  LibraryDetailHeading,
} from "@/features/library/components/detail/library-detail-shell";
import {
  buildDownloadFilename,
  getGenerationModelImage,
  getGenerationModelName,
  getGenerationProductImage,
  getGenerationProductName,
} from "@/features/library/utils";
import { useDeleteReferenceGeneration } from "@/hooks/reference-generations/use-delete-reference-generation";
import { useOpenInReference } from "@/hooks/reference-generations/use-open-in-reference";
import type { ReferenceGenerationView } from "@/types/reference-generation";

export function ReferenceDetailContent({
  generation,
  createdAt,
}: {
  generation: ReferenceGenerationView;
  createdAt: string;
}) {
  const router = useRouter();
  const deleteReferenceGeneration = useDeleteReferenceGeneration();
  const { openInReference, isPreparing, error } = useOpenInReference();
  const productName = getGenerationProductName(generation);
  const productImage = getGenerationProductImage(generation);
  const modelName = getGenerationModelName(generation);
  const modelImage = getGenerationModelImage(generation);
  const outputUrl = generation.outputUrl;

  return (
    <LibraryDetailFrame
      image={outputUrl}
      imageAlt={`${productName} reference shot`}
    >
      <LibraryDetailHeading
        eyebrow="Reference"
        title={productName}
        createdAt={createdAt}
      />
      <div className="space-y-4">
        <LibraryAssetRow
          src={generation.referenceImageUrl}
          label="Reference"
          name="Scene lock"
        />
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
        <LibraryAssetRow
          src={productImage}
          label="Product"
          name={productName}
        />
        {generation.clothingImageUrl ? (
          <LibraryAssetRow
            src={generation.clothingImageUrl}
            label="Top"
            name="Uploaded top"
            detail="Used in this take"
          />
        ) : null}
      </div>
      <LibraryDetailActions
        open={{
          label: "Open in Reference",
          onOpen: () => {
            void openInReference(generation);
          },
          isPreparing,
          error,
        }}
        downloadUrl={outputUrl}
        downloadFilename={
          outputUrl ? buildDownloadFilename(productName, outputUrl) : ""
        }
        isDeleting={deleteReferenceGeneration.isPending}
        isDeleteError={deleteReferenceGeneration.isError}
        onCancelDelete={() => deleteReferenceGeneration.reset()}
        onConfirmDelete={() => {
          deleteReferenceGeneration.mutate(generation.id, {
            onSuccess: () => {
              router.push(APP_ROUTES.library);
            },
          });
        }}
      />
    </LibraryDetailFrame>
  );
}
