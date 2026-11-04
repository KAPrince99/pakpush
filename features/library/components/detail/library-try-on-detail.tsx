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
import { useDeleteGeneration } from "@/hooks/generations/use-delete-generation";
import { useOpenInStudio } from "@/hooks/studio/use-open-in-studio";
import type { GenerationView } from "@/types/generation";

export function TryOnDetailContent({
  generation,
  createdAt,
}: {
  generation: GenerationView;
  createdAt: string;
}) {
  const router = useRouter();
  const { openInStudio, isPreparing, error } = useOpenInStudio();
  const deleteGeneration = useDeleteGeneration();
  const productName = getGenerationProductName(generation);
  const productImage = getGenerationProductImage(generation);
  const modelName = getGenerationModelName(generation);
  const modelImage = getGenerationModelImage(generation);
  const outputUrl = generation.outputUrl;

  return (
    <LibraryDetailFrame
      image={outputUrl}
      imageAlt={`${productName} try-on`}
    >
      <LibraryDetailHeading
        eyebrow="Virtual Try-On"
        title={productName}
        createdAt={createdAt}
      />
      <div className="space-y-4">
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
          label: "Open in Studio",
          onOpen: () => {
            void openInStudio(generation);
          },
          isPreparing,
          error,
        }}
        downloadUrl={outputUrl}
        downloadFilename={
          outputUrl ? buildDownloadFilename(productName, outputUrl) : ""
        }
        isDeleting={deleteGeneration.isPending}
        isDeleteError={deleteGeneration.isError}
        onCancelDelete={() => deleteGeneration.reset()}
        onConfirmDelete={() => {
          deleteGeneration.mutate(generation.id, {
            onSuccess: () => {
              router.push(APP_ROUTES.library);
            },
          });
        }}
      />
    </LibraryDetailFrame>
  );
}
