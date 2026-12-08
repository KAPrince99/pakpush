"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import { LibraryProjectGallery } from "@/features/library/components/detail/library-project-gallery";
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
import { VIRTUAL_TRY_ON_LAB_LABEL } from "@/features/virtual-try-on/constants";
import { useDeleteVirtualTryOnGeneration } from "@/hooks/virtual-try-on-generations/use-delete-virtual-try-on-generation";
import { useOpenVirtualTryOn } from "@/hooks/virtual-try-on-generations/use-open-virtual-try-on";
import type { GenerationView } from "@/types/generation";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";

export function VirtualTryOnDetailContent({
  generation,
  virtualTryOn,
  createdAt,
  projectName,
}: {
  generation: GenerationView;
  virtualTryOn: VirtualTryOnGenerationView;
  createdAt: string;
  projectName?: string;
}) {
  const router = useRouter();
  const deleteVirtualTryOnGeneration = useDeleteVirtualTryOnGeneration();
  const { openVirtualTryOn, isPreparing, error } = useOpenVirtualTryOn();
  const productName = getGenerationProductName(generation);
  const productImage = getGenerationProductImage(generation);
  const modelName = getGenerationModelName(generation);
  const modelImage = getGenerationModelImage(generation);
  const [title, setTitle] = useState(
    () => projectName?.trim() || productName,
  );
  const outputUrl = virtualTryOn.outputUrl;

  return (
    <>
      <LibraryDetailFrame image={outputUrl} imageAlt={`${productName} try-on`}>
        <LibraryDetailHeading
          eyebrow={VIRTUAL_TRY_ON_LAB_LABEL}
          title={title}
          createdAt={createdAt}
          projectId={virtualTryOn.projectId}
          onTitleChange={setTitle}
        />
        <div className="space-y-4">
          <LibraryAssetRow
            src={modelImage}
            label="Photo"
            name={modelName}
            detail="Uploaded photo"
          />
          <LibraryAssetRow
            src={productImage}
            label="Glasses"
            name={productName}
            detail={
              virtualTryOn.productSource === "upload"
                ? "Uploaded glasses"
                : "Catalog glasses"
            }
          />
        </div>
        <LibraryDetailActions
          open={{
            label: `Open ${VIRTUAL_TRY_ON_LAB_LABEL}`,
            onOpen: () => {
              void openVirtualTryOn(virtualTryOn);
            },
            isPreparing,
            error,
          }}
          downloadUrl={outputUrl}
          downloadFilename={
            outputUrl ? buildDownloadFilename(productName, outputUrl) : ""
          }
          postImageUrls={outputUrl ? [outputUrl] : []}
          isDeleting={deleteVirtualTryOnGeneration.isPending}
          isDeleteError={deleteVirtualTryOnGeneration.isError}
          onCancelDelete={() => deleteVirtualTryOnGeneration.reset()}
          onConfirmDelete={() => {
            deleteVirtualTryOnGeneration.mutate(virtualTryOn.id, {
              onSuccess: () => {
                router.push(APP_ROUTES.library);
              },
            });
          }}
        />
      </LibraryDetailFrame>
      <LibraryProjectGallery
        kind="try-on"
        projectId={virtualTryOn.projectId}
        activeGenerationId={virtualTryOn.id}
      />
    </>
  );
}
