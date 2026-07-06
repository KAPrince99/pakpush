"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { getGenerationOutputs } from "@/features/generations/get-generation-outputs";
import {
  formatGenerationDate,
  getGenerationModelImage,
  getGenerationModelName,
  getGenerationProductImage,
  getGenerationProductName,
} from "@/features/library/utils";
import { useDeleteGeneration } from "@/hooks/generations/use-delete-generation";
import { useGeneration } from "@/hooks/generations/use-generation";
import { useDownloadImage } from "@/hooks/use-download-image";
import { useOpenInStudio } from "@/hooks/studio/use-open-in-studio";
import type { Generation } from "@/types/generation";

function buildDownloadFilename(productName: string, url: string): string {
  const extension = url.split("?")[0].split(".").pop() || "png";
  const slug =
    productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "try-on";

  return `pakstudios-${slug}.${extension}`;
}

type LibraryGenerationDetailProps = {
  generationId: string;
};

function DetailShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <Link
        href={APP_ROUTES.library}
        className="mb-6 inline-flex items-center gap-1 text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <span aria-hidden="true">&larr;</span> Library
      </Link>
      {children}
    </div>
  );
}

function AssetThumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="64px"
          className="object-contain p-1"
        />
      ) : null}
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
        className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
      >
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Delete this generation?
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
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
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function GenerationDetailContent({ generation }: { generation: Generation }) {
  const router = useRouter();
  const { openInStudio, isPreparing, error } = useOpenInStudio();
  const deleteGeneration = useDeleteGeneration();
  const {
    download,
    isDownloading,
    error: downloadError,
  } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const output = getGenerationOutputs(generation)[0];
  const productName = getGenerationProductName(generation);
  const productImage = getGenerationProductImage(generation);
  const modelName = getGenerationModelName(generation);
  const modelImage = getGenerationModelImage(generation);
  const isUploadedModel = generation.model_source === "upload";
  const createdAt = formatGenerationDate(generation.created_at);

  function handleConfirmDelete() {
    deleteGeneration.mutate(generation.id, {
      onSuccess: () => {
        router.push(APP_ROUTES.library);
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
        {output ? (
          <Image
            src={output.url}
            alt={`${productName} try-on`}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-contain"
            priority
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            This generation has no output image.
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {productName}
          </h1>
          {createdAt ? (
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Generated {createdAt}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <AssetThumb src={modelImage} alt={modelName} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                Model
              </p>
              <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {modelName}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isUploadedModel ? "Uploaded model" : "Preset model"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <AssetThumb src={productImage} alt={productName} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                Product
              </p>
              <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {productName}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-auto space-y-2">
          <Button
            className="w-full"
            onClick={() => openInStudio(generation)}
            disabled={isPreparing}
          >
            {isPreparing ? "Opening..." : "Studio"}
          </Button>
          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
            Opens the Studio with this model and product ready to generate
            again.
          </p>
          {error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {output ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                download(
                  output.url,
                  buildDownloadFilename(productName, output.url),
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

export function LibraryGenerationDetail({
  generationId,
}: LibraryGenerationDetailProps) {
  const { data: generation, isLoading, isError } = useGeneration(generationId);

  if (isLoading) {
    return (
      <DetailShell>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="aspect-[3/4] w-full animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
          <div className="space-y-4">
            <div className="h-6 w-2/3 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
          </div>
        </div>
      </DetailShell>
    );
  }

  if (isError || !generation) {
    return (
      <DetailShell>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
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
      <GenerationDetailContent generation={generation} />
    </DetailShell>
  );
}
