"use client";

import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_LAB_LABEL } from "@/features/flat-lay/constants";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import { LibraryGarmentAssets } from "@/features/library/components/detail/library-garment-assets";
import {
  LibraryDetailFrame,
  LibraryDetailHeading,
} from "@/features/library/components/detail/library-detail-shell";
import { buildDownloadFilename } from "@/features/library/utils";
import { useDeleteFlatLayGeneration } from "@/hooks/flat-lay-generations/use-delete-flat-lay-generation";
import { useOpenFlatLay } from "@/hooks/flat-lay-generations/use-open-flat-lay";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export function FlatLayDetailContent({
  generation,
  createdAt,
}: {
  generation: FlatLayGenerationView;
  createdAt: string;
}) {
  const router = useRouter();
  const deleteFlatLayGeneration = useDeleteFlatLayGeneration();
  const { openFlatLay, isPreparing, error } = useOpenFlatLay();
  const outputUrl = generation.outputUrl;

  return (
    <LibraryDetailFrame
      aspectClassName="aspect-[4/5]"
      image={outputUrl}
      imageAlt="Generated product photo"
    >
      <LibraryDetailHeading
        eyebrow={FLAT_LAY_LAB_LABEL}
        title={FLAT_LAY_LAB_LABEL}
        createdAt={createdAt}
      />
      <div className="space-y-4">
        <LibraryGarmentAssets
          topFrontUrl={generation.topFrontUrl}
          topBackUrl={generation.topBackUrl}
          bottomFrontUrl={generation.bottomFrontUrl}
          bottomBackUrl={generation.bottomBackUrl}
        />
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
  );
}
