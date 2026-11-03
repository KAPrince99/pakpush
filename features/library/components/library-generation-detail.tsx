"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_LAB_LABEL } from "@/features/flat-lay/constants";
import { IMAGE_REFERENCE_LAB_LABEL } from "@/features/image-reference/constants";
import { ON_MODEL_LAB_LABEL } from "@/features/on-model/constants";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import { LibraryImage } from "@/features/library/components/library-image";
import {
  formatGenerationDate,
  getCampaignProductImage,
  getCampaignProductName,
  getGenerationModelImage,
  getGenerationModelName,
  getGenerationProductImage,
  getGenerationProductName,
  getOptionalGenerationModelImage,
  getOptionalGenerationModelName,
} from "@/features/library/utils";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";
import { useDeleteCampaignGeneration } from "@/hooks/campaign-generations/use-delete-campaign-generation";
import { useDeleteGeneration } from "@/hooks/generations/use-delete-generation";
import { useDeleteModelGeneration } from "@/hooks/model-generations/use-delete-model-generation";
import { useDeleteFlatLayGeneration } from "@/hooks/flat-lay-generations/use-delete-flat-lay-generation";
import { useOpenFlatLay } from "@/hooks/flat-lay-generations/use-open-flat-lay";
import { useDeleteImageReferenceGeneration } from "@/hooks/image-reference-generations/use-delete-image-reference-generation";
import { useOpenImageReference } from "@/hooks/image-reference-generations/use-open-image-reference";
import { useOpenOnModel } from "@/hooks/on-model-generations/use-open-on-model";
import { useDeleteOnModelGeneration } from "@/hooks/on-model-generations/use-delete-on-model-generation";
import { useDeleteReferenceGeneration } from "@/hooks/reference-generations/use-delete-reference-generation";
import { useLibraryItem } from "@/hooks/library/use-library-item";
import { useDownloadImage } from "@/hooks/use-download-image";
import { cn } from "@/lib/utils";
import { useOpenInStudio } from "@/hooks/studio/use-open-in-studio";
import { useOpenInReference } from "@/hooks/reference-generations/use-open-in-reference";
import { useOpenModelPortraitInStudio } from "@/hooks/studio/use-open-model-portrait-in-studio";
import { useAddUserModelFromGeneration } from "@/hooks/user-models/use-add-user-model-from-generation";
import { useUserModels } from "@/hooks/user-models/use-user-models";
import { USER_MODEL_NAME_MAX_LENGTH } from "@/schemas/user-models/user-model.schema";
import type { CampaignGeneration } from "@/types/campaign-generation";
import type { Generation } from "@/types/generation";
import type { ModelGeneration } from "@/types/model-generation";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";
import type { ReferenceGeneration } from "@/types/reference-generation";

function buildDownloadFilename(label: string, url: string): string {
  const extension = url.split("?")[0].split(".").pop() || "webp";
  const slug =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "generation";

  return `pakpush-${slug}.${extension}`;
}

type LibraryGenerationDetailProps = {
  kind: LibraryItemKind;
  generationId: string;
};

function DetailShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <Link
        href={APP_ROUTES.library}
        className="mb-6 inline-flex items-center gap-1 text-sm text-foreground transition-colors"
      >
        <span aria-hidden="true">&larr;</span> Library
      </Link>
      {children}
    </div>
  );
}

function DeleteConfirmDialog({
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: {
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Delete generation"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
      >
        <h2 className="text-base font-semibold text-foreground">
          Delete this generation?
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          This permanently removes the generation and its stored images. This
          can&apos;t be undone.
        </p>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
          >
            <span className="inline-flex items-center gap-2" aria-live="polite">
              {isDeleting ? (
                <span
                  aria-hidden="true"
                  className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              ) : null}
              Delete
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

function TryOnDetailContent({ generation }: { generation: Generation }) {
  const router = useRouter();
  const { openInStudio, isPreparing, error } = useOpenInStudio();
  const deleteGeneration = useDeleteGeneration();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const productName = getGenerationProductName(generation);
  const productImage = getGenerationProductImage(generation);
  const modelName = getGenerationModelName(generation);
  const modelImage = getGenerationModelImage(generation);
  const isUploadedModel = generation.model_source === "upload";
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;

  function handleConfirmDelete() {
    deleteGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {outputUrl ? (
          <LibraryImage
            src={outputUrl}
            alt={`${productName} try-on`}
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Virtual Try-On
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {productName}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">
              Generated {createdAt}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <LibraryAssetRow
            src={modelImage}
            label="Model"
            name={modelName}
            detail={isUploadedModel ? "Uploaded model" : "Preset model"}
          />
          <LibraryAssetRow
            src={productImage}
            label="Product"
            name={productName}
          />
          {generation.clothing_image_url ? (
            <LibraryAssetRow
              src={generation.clothing_image_url}
              label="Top"
              name="Uploaded top"
              detail="Used in this take"
            />
          ) : null}
        </div>

        <div className="mt-auto space-y-2">
          <Button
            className="w-full"
            onClick={() => openInStudio(generation)}
            disabled={isPreparing}
          >
            {isPreparing ? "Opening..." : "Open in Studio"}
          </Button>
          {error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {outputUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  outputUrl,
                  buildDownloadFilename(productName, outputUrl),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteGeneration.isPending}
          error={
            deleteGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteGeneration.isPending) {
              deleteGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function ModelDetailContent({ generation }: { generation: ModelGeneration }) {
  const router = useRouter();
  const deleteModelGeneration = useDeleteModelGeneration();
  const addUserModel = useAddUserModelFromGeneration();
  const { data: userModels } = useUserModels();
  const {
    openModelPortraitInStudio,
    isPreparing,
    error: openError,
  } = useOpenModelPortraitInStudio();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [modelName, setModelName] = useState("");
  const [savedModelId, setSavedModelId] = useState<string | null>(null);
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;

  const existingSaved = userModels?.find(
    (model) => model.source_model_generation_id === generation.id,
  );
  const activeSavedId = savedModelId ?? existingSaved?.id ?? null;
  const activeSavedName = existingSaved?.name ?? modelName;

  const canAdd =
    Boolean(outputUrl) && generation.status === "completed" && !activeSavedId;

  function handleConfirmDelete() {
    deleteModelGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  function handleAddToModels() {
    if (!canAdd) {
      return;
    }

    addUserModel.mutate(
      {
        modelGenerationId: generation.id,
        name: modelName,
      },
      {
        onSuccess: (userModel) => {
          setSavedModelId(userModel.id);
          setModelName(userModel.name);
        },
      },
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {outputUrl ? (
          <LibraryImage
            src={outputUrl}
            alt="Studio model portrait"
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Model Generation
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            Studio portrait
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">
              Generated {createdAt}
            </p>
          ) : null}
        </div>

        <LibraryAssetRow
          src={generation.source_image_url}
          label="Source"
          name="Uploaded photo"
        />

        {canAdd || activeSavedId ? (
          <div className="space-y-3 rounded-xl border border-border bg-surface p-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Save as model
              </p>
              <p className="mt-1 text-xs text-muted">
                Name this portrait to reuse it in Try-On and Reference.
              </p>
            </div>
            {activeSavedId ? (
              <p className="text-sm font-medium text-foreground">
                Saved as {activeSavedName}
              </p>
            ) : (
              <>
                <label className="block">
                  <span className="sr-only">Model name</span>
                  <input
                    type="text"
                    value={modelName}
                    onChange={(event) => setModelName(event.target.value)}
                    maxLength={USER_MODEL_NAME_MAX_LENGTH}
                    placeholder="e.g. Trains"
                    className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none placeholder:text-muted focus:border-accent"
                  />
                </label>
                <Button
                  className="w-full"
                  onClick={handleAddToModels}
                  disabled={
                    addUserModel.isPending || modelName.trim().length === 0
                  }
                >
                  {addUserModel.isPending ? "Saving..." : "Add to models"}
                </Button>
                {addUserModel.isError ? (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {addUserModel.error.message}
                  </p>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        <div className="mt-auto space-y-2">
          {outputUrl ? (
            <Button
              className="w-full"
              onClick={() =>
                openModelPortraitInStudio({
                  imageUrl: outputUrl,
                  modelId: activeSavedId ?? undefined,
                  name: activeSavedName.trim() || "Studio portrait",
                })
              }
              disabled={isPreparing}
            >
              {isPreparing ? "Opening..." : "Open in Studio"}
            </Button>
          ) : null}
          {openError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {openError}
            </p>
          ) : null}
          {outputUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  outputUrl,
                  buildDownloadFilename("model-portrait", outputUrl),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteModelGeneration.isPending}
          error={
            deleteModelGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteModelGeneration.isPending) {
              deleteModelGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function ReferenceDetailContent({
  generation,
}: {
  generation: ReferenceGeneration;
}) {
  const router = useRouter();
  const deleteReferenceGeneration = useDeleteReferenceGeneration();
  const { openInReference, isPreparing, error } = useOpenInReference();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const productName = getGenerationProductName(generation);
  const productImage = getGenerationProductImage(generation);
  const modelName = getGenerationModelName(generation);
  const modelImage = getGenerationModelImage(generation);
  const isUploadedModel = generation.model_source === "upload";
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;

  function handleConfirmDelete() {
    deleteReferenceGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {outputUrl ? (
          <LibraryImage
            src={outputUrl}
            alt={`${productName} reference shot`}
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Reference
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {productName}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">
              Generated {createdAt}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <LibraryAssetRow
            src={generation.reference_image_url}
            label="Reference"
            name="Scene lock"
          />
          <LibraryAssetRow
            src={modelImage}
            label="Model"
            name={modelName}
            detail={isUploadedModel ? "Uploaded model" : "Preset model"}
          />
          <LibraryAssetRow
            src={productImage}
            label="Product"
            name={productName}
          />
          {generation.clothing_image_url ? (
            <LibraryAssetRow
              src={generation.clothing_image_url}
              label="Top"
              name="Uploaded top"
              detail="Used in this take"
            />
          ) : null}
        </div>

        <div className="mt-auto space-y-2">
          <Button
            className="w-full"
            onClick={() => openInReference(generation)}
            disabled={isPreparing}
          >
            {isPreparing ? "Opening..." : "Open in Reference"}
          </Button>
          {error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {outputUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  outputUrl,
                  buildDownloadFilename(productName, outputUrl),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteReferenceGeneration.isPending}
          error={
            deleteReferenceGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteReferenceGeneration.isPending) {
              deleteReferenceGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function CampaignDetailContent({
  generation,
}: {
  generation: CampaignGeneration;
}) {
  const router = useRouter();
  const deleteCampaignGeneration = useDeleteCampaignGeneration();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const productName = getCampaignProductName(generation);
  const productImage = getCampaignProductImage(generation);
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;

  function handleConfirmDelete() {
    deleteCampaignGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {outputUrl ? (
          <LibraryImage
            src={outputUrl}
            alt={`${productName} campaign shot`}
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Glasses Campaign
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {productName}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">
              Generated {createdAt}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <LibraryAssetRow
            src={generation.reference_image_url}
            label="Reference"
            name="Campaign still"
          />
          <LibraryAssetRow
            src={productImage}
            label="Product"
            name={productName}
          />
        </div>

        <div className="mt-auto space-y-2">
          <Link
            href={APP_ROUTES.campaign}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Open Glasses Campaign
          </Link>
          {outputUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  outputUrl,
                  buildDownloadFilename(productName, outputUrl),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteCampaignGeneration.isPending}
          error={
            deleteCampaignGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteCampaignGeneration.isPending) {
              deleteCampaignGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function ImageReferenceDetailContent({
  generation,
}: {
  generation: ImageReferenceGeneration;
}) {
  const router = useRouter();
  const deleteImageReferenceGeneration = useDeleteImageReferenceGeneration();
  const { openImageReference, isPreparing, error } = useOpenImageReference();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const modelName = getOptionalGenerationModelName(generation);
  const modelImage = getOptionalGenerationModelImage(generation);
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;

  function handleConfirmDelete() {
    deleteImageReferenceGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {outputUrl ? (
          <LibraryImage
            src={outputUrl}
            alt="Generated image reference"
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {IMAGE_REFERENCE_LAB_LABEL}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {IMAGE_REFERENCE_LAB_LABEL}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">Generated {createdAt}</p>
          ) : null}
        </div>

        <div className="space-y-4">
          <LibraryAssetRow
            src={generation.reference_image_url}
            label="Photo"
            name="Reference photo"
          />
          {modelName ? (
            <LibraryAssetRow
              src={modelImage}
              label="Model"
              name={modelName}
              detail={
                generation.model_source === "upload"
                  ? "Uploaded model"
                  : "Preset model"
              }
            />
          ) : null}
          {generation.top_front_url ? (
            <LibraryAssetRow
              src={generation.top_front_url}
              label="Top"
              name="Front"
            />
          ) : null}
          {generation.top_back_url ? (
            <LibraryAssetRow
              src={generation.top_back_url}
              label="Top"
              name="Back"
            />
          ) : null}
          {generation.bottom_front_url ? (
            <LibraryAssetRow
              src={generation.bottom_front_url}
              label="Bottom"
              name="Front"
            />
          ) : null}
          {generation.bottom_back_url ? (
            <LibraryAssetRow
              src={generation.bottom_back_url}
              label="Bottom"
              name="Back"
            />
          ) : null}
        </div>

        <div className="mt-auto space-y-2">
          <Button
            className="w-full"
            onClick={() => openImageReference(generation)}
            disabled={isPreparing}
          >
            {isPreparing ? "Opening..." : `Open ${IMAGE_REFERENCE_LAB_LABEL}`}
          </Button>
          {error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {outputUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  outputUrl,
                  buildDownloadFilename("image-reference", outputUrl),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteImageReferenceGeneration.isPending}
          error={
            deleteImageReferenceGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteImageReferenceGeneration.isPending) {
              deleteImageReferenceGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function OnModelDetailContent({
  generation,
}: {
  generation: OnModelGeneration;
}) {
  const router = useRouter();
  const deleteOnModelGeneration = useDeleteOnModelGeneration();
  const { openOnModel, isPreparing, error } = useOpenOnModel();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [shownView, setShownView] = useState<"front" | "back">("front");
  const modelName = getOptionalGenerationModelName(generation);
  const modelImage = getOptionalGenerationModelImage(generation);
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;
  const outputBackUrl = generation.output_back_url;
  const shownUrl =
    shownView === "back" && outputBackUrl ? outputBackUrl : outputUrl;

  function handleConfirmDelete() {
    deleteOnModelGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {shownUrl ? (
          <LibraryImage
            src={shownUrl}
            alt={
              shownView === "back"
                ? "Generated on-model photo from behind"
                : "Generated on-model photo"
            }
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
        {outputUrl && outputBackUrl ? (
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
        ) : null}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {ON_MODEL_LAB_LABEL}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {ON_MODEL_LAB_LABEL}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">Generated {createdAt}</p>
          ) : null}
        </div>

        <div className="space-y-4">
          {modelName ? (
            <LibraryAssetRow
              src={modelImage}
              label="Model"
              name={modelName}
              detail={
                generation.model_source === "upload"
                  ? "Uploaded model"
                  : "Preset model"
              }
            />
          ) : null}
          {generation.top_front_url ? (
            <LibraryAssetRow
              src={generation.top_front_url}
              label="Top"
              name="Front"
            />
          ) : null}
          {generation.top_back_url ? (
            <LibraryAssetRow
              src={generation.top_back_url}
              label="Top"
              name="Back"
            />
          ) : null}
          {generation.bottom_front_url ? (
            <LibraryAssetRow
              src={generation.bottom_front_url}
              label="Bottom"
              name="Front"
            />
          ) : null}
          {generation.bottom_back_url ? (
            <LibraryAssetRow
              src={generation.bottom_back_url}
              label="Bottom"
              name="Back"
            />
          ) : null}
        </div>

        <div className="mt-auto space-y-2">
          <Button
            className="w-full"
            onClick={() => openOnModel(generation)}
            disabled={isPreparing}
          >
            {isPreparing ? "Opening..." : `Open ${ON_MODEL_LAB_LABEL}`}
          </Button>
          {error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {shownUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  shownUrl,
                  buildDownloadFilename(
                    shownView === "back" ? "on-model-back" : "on-model",
                    shownUrl,
                  ),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteOnModelGeneration.isPending}
          error={
            deleteOnModelGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteOnModelGeneration.isPending) {
              deleteOnModelGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function FlatLayDetailContent({
  generation,
}: {
  generation: FlatLayGeneration;
}) {
  const router = useRouter();
  const deleteFlatLayGeneration = useDeleteFlatLayGeneration();
  const { openFlatLay, isPreparing, error } = useOpenFlatLay();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const createdAt = formatGenerationDate(generation.created_at);
  const outputUrl = generation.output_url;

  function handleConfirmDelete() {
    deleteFlatLayGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-hover">
        {outputUrl ? (
          <LibraryImage
            src={outputUrl}
            alt="Generated flat-lay photo"
            eager
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {FLAT_LAY_LAB_LABEL}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {FLAT_LAY_LAB_LABEL}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-muted">Generated {createdAt}</p>
          ) : null}
        </div>

        <div className="space-y-4">
          {generation.top_front_url ? (
            <LibraryAssetRow
              src={generation.top_front_url}
              label="Top"
              name="Front"
            />
          ) : null}
          {generation.top_back_url ? (
            <LibraryAssetRow
              src={generation.top_back_url}
              label="Top"
              name="Back"
            />
          ) : null}
          {generation.bottom_front_url ? (
            <LibraryAssetRow
              src={generation.bottom_front_url}
              label="Bottom"
              name="Front"
            />
          ) : null}
          {generation.bottom_back_url ? (
            <LibraryAssetRow
              src={generation.bottom_back_url}
              label="Bottom"
              name="Back"
            />
          ) : null}
        </div>

        <div className="mt-auto space-y-2">
          <Button
            className="w-full"
            onClick={() => openFlatLay(generation)}
            disabled={isPreparing}
          >
            {isPreparing ? "Opening..." : `Open ${FLAT_LAY_LAB_LABEL}`}
          </Button>
          {error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {outputUrl ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  outputUrl,
                  buildDownloadFilename("flat-lay", outputUrl),
                )
              }
              disabled={isDownloading}
            >
              {isDownloading ? "Downloading..." : "Download image"}
            </Button>
          ) : null}
          {downloadError ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
          <Button
            variant="ghost"
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete generation
          </Button>
        </div>
      </aside>

      {isConfirmingDelete ? (
        <DeleteConfirmDialog
          isDeleting={deleteFlatLayGeneration.isPending}
          error={
            deleteFlatLayGeneration.isError
              ? "Unable to delete this generation. Please try again."
              : null
          }
          onCancel={() => {
            if (!deleteFlatLayGeneration.isPending) {
              deleteFlatLayGeneration.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}

function LibraryItemDetailContent({ item }: { item: LibraryItem }) {
  if (item.kind === "model") {
    return <ModelDetailContent generation={item.generation} />;
  }

  if (item.kind === "reference") {
    return <ReferenceDetailContent generation={item.generation} />;
  }

  if (item.kind === "campaign") {
    return <CampaignDetailContent generation={item.generation} />;
  }

  if (item.kind === "image-reference") {
    return <ImageReferenceDetailContent generation={item.generation} />;
  }

  if (item.kind === "on-model") {
    return <OnModelDetailContent generation={item.generation} />;
  }

  if (item.kind === "flat-lay") {
    return <FlatLayDetailContent generation={item.generation} />;
  }

  return <TryOnDetailContent generation={item.generation} />;
}

export function LibraryGenerationDetail({
  kind,
  generationId,
}: LibraryGenerationDetailProps) {
  const { data: item, isLoading, isError } = useLibraryItem(kind, generationId);

  if (isLoading) {
    return (
      <DetailShell>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="aspect-[3/4] w-full animate-pulse rounded-2xl bg-hover" />
          <div className="space-y-4">
            <div className="h-6 w-2/3 animate-pulse rounded bg-hover" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-hover" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-hover" />
          </div>
        </div>
      </DetailShell>
    );
  }

  if (isError || !item) {
    return (
      <DetailShell>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-hover px-6 py-16 text-center">
          <p className="text-sm text-muted">
            This generation could not be found.
          </p>
          <Link href={APP_ROUTES.library} className="mt-4">
            <Button variant="secondary">Back to Library</Button>
          </Link>
        </div>
      </DetailShell>
    );
  }

  return (
    <DetailShell>
      <LibraryItemDetailContent item={item} />
    </DetailShell>
  );
}
