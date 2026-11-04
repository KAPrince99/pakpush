"use client";

import Link from "next/link";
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
  getCampaignProductImage,
  getCampaignProductName,
} from "@/features/library/utils";
import { useDeleteCampaignGeneration } from "@/hooks/campaign-generations/use-delete-campaign-generation";
import type { CampaignGenerationView } from "@/types/campaign-generation";

export function CampaignDetailContent({
  generation,
  createdAt,
}: {
  generation: CampaignGenerationView;
  createdAt: string;
}) {
  const router = useRouter();
  const deleteCampaignGeneration = useDeleteCampaignGeneration();
  const productName = getCampaignProductName(generation);
  const productImage = getCampaignProductImage(generation);
  const outputUrl = generation.outputUrl;

  return (
    <LibraryDetailFrame
      image={outputUrl}
      imageAlt={`${productName} campaign shot`}
    >
      <LibraryDetailHeading
        eyebrow="Glasses Campaign"
        title={productName}
        createdAt={createdAt}
      />
      <div className="space-y-4">
        <LibraryAssetRow
          src={generation.referenceImageUrl}
          label="Reference"
          name="Campaign still"
        />
        <LibraryAssetRow
          src={productImage}
          label="Product"
          name={productName}
        />
      </div>
      <LibraryDetailActions
        openSlot={
          <Link
            href={APP_ROUTES.campaign}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Open Glasses Campaign
          </Link>
        }
        downloadUrl={outputUrl}
        downloadFilename={
          outputUrl ? buildDownloadFilename(productName, outputUrl) : ""
        }
        isDeleting={deleteCampaignGeneration.isPending}
        isDeleteError={deleteCampaignGeneration.isError}
        onCancelDelete={() => deleteCampaignGeneration.reset()}
        onConfirmDelete={() => {
          deleteCampaignGeneration.mutate(generation.id, {
            onSuccess: () => {
              router.push(APP_ROUTES.library);
            },
          });
        }}
      />
    </LibraryDetailFrame>
  );
}
