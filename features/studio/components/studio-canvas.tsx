"use client";

import Image from "next/image";
import { getActiveModel } from "@/features/models/get-active-model";
import { getActiveProduct } from "@/features/products/get-active-product";
import type { StudioStepId } from "@/features/studio/constants";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { useStudioStore } from "@/features/studio/store/studio-store";

type PreviewContent = {
  src: string;
  alt: string;
  title: string;
  subtitle: string;
  isBlob: boolean;
  kind: "model" | "product";
};

type StepPreviewInput = {
  activeStep: StudioStepId;
  activeModel: ReturnType<typeof getActiveModel>;
  product: ReturnType<typeof getActiveProduct>;
};

function getStepPreview({
  activeStep,
  activeModel,
  product,
}: StepPreviewInput): PreviewContent | null {
  if (activeStep === "model") {
    if (!activeModel) {
      return null;
    }

    return {
      src: activeModel.imageUrl,
      alt: activeModel.name,
      title: activeModel.name,
      subtitle:
        activeModel.source === "upload"
          ? "Uploaded model · continue to product selection"
          : "Preset model · continue to product selection",
      isBlob: activeModel.source === "upload",
      kind: "model",
    };
  }

  if (activeStep === "product") {
    if (!product) {
      return null;
    }

    return {
      src: product.imageUrl,
      alt: product.name,
      title: product.source === "upload" ? product.fileName ?? product.name : product.name,
      subtitle:
        product.source === "upload"
          ? "Custom glasses · product identity preserved in generation"
          : `${product.color} · product identity preserved in generation`,
      isBlob: product.source === "upload",
      kind: "product",
    };
  }

  if (activeModel) {
    return {
      src: activeModel.imageUrl,
      alt: activeModel.name,
      title: activeModel.name,
      subtitle: product
        ? `Ready to generate with ${product.name}`
        : activeModel.source === "upload"
          ? "Uploaded model · select a product to generate"
          : "Preset model · select a product to generate",
      isBlob: activeModel.source === "upload",
      kind: "model",
    };
  }

  if (product) {
    return {
      src: product.imageUrl,
      alt: product.name,
      title: product.source === "upload" ? product.fileName ?? product.name : product.name,
      subtitle:
        product.source === "upload"
          ? "Custom glasses · add a model to generate the try-on"
          : `${product.color} · add a model to generate the try-on`,
      isBlob: product.source === "upload",
      kind: "product",
    };
  }

  return null;
}

function getEmptyStateCopy(activeStep: StudioStepId) {
  if (activeStep === "model") {
    return {
      title: "No model selected",
      description:
        "Pick a preset model or upload a portrait to preview it here.",
    };
  }

  if (activeStep === "product") {
    return {
      title: "No product selected",
      description: "Choose catalog glasses or upload a custom packshot to preview them here.",
    };
  }

  if (activeStep === "clothing") {
    return {
      title: "No top uploaded",
      description:
        "Optional. Upload a shirt, tank, or hoodie on a flat lay or hanger, or skip to keep the model's clothes.",
    };
  }

  return {
    title: "No preview yet",
    description:
      "Select a model and product first, then generate your virtual try-on.",
  };
}

function PreviewImage({
  src,
  alt,
  isBlob,
}: {
  src: string;
  alt: string;
  isBlob: boolean;
}) {
  if (isBlob) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 h-full w-full object-contain p-3"
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="300px"
      className="object-contain p-3"
      priority
    />
  );
}

function PreviewMedia({
  preview,
}: {
  preview: PreviewContent;
}) {
  if (preview.kind === "model") {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <div className="relative aspect-[3/4] w-full max-w-[240px] sm:max-w-[300px]">
          <PreviewImage
            src={preview.src}
            alt={preview.alt}
            isBlob={preview.isBlob}
          />
        </div>
      </div>
    );
  }

  return (
    <PreviewImage
      src={preview.src}
      alt={preview.alt}
      isBlob={preview.isBlob}
    />
  );
}

export function StudioCanvas() {
  const activeStep = useStudioStore((state) => state.activeStep);
  const selectedModelId = useStudioStore((state) => state.selectedModelId);
  const uploadedModel = useStudioStore((state) => state.uploadedModel);
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const uploadedProduct = useStudioStore((state) => state.uploadedProduct);

  const activeModel = getActiveModel({ selectedModelId, uploadedModel });
  const product = getActiveProduct({ selectedProductId, uploadedProduct });
  const preview = getStepPreview({ activeStep, activeModel, product });
  const emptyState = getEmptyStateCopy(activeStep);
  const ImageIcon = studioIcons.image;

  return (
    <section
      aria-label="Preview canvas"
      className="flex min-h-[320px] flex-1 flex-col lg:min-h-[560px]"
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Preview
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {preview?.subtitle ?? emptyState.description}
          </p>
        </div>
      </div>

      {preview ? (
        <div className="flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 lg:min-h-full">
          <div className="relative min-h-[240px] flex-1 bg-zinc-50 dark:bg-zinc-900/50">
            <PreviewMedia preview={preview} />
          </div>
          <div className="border-t border-zinc-200 px-5 py-4 dark:border-zinc-800">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {preview.title}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {preview.subtitle}
            </p>
          </div>
        </div>
      ) : (
        <StudioEmptyState
          className="min-h-[280px] flex-1 lg:min-h-full"
          icon={<ImageIcon />}
          title={emptyState.title}
          description={emptyState.description}
        />
      )}
    </section>
  );
}
