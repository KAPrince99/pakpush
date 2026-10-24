"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { getActiveModel } from "@/features/models/get-active-model";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { cn } from "@/lib/utils";

export function ImageReferenceSessionItems() {
  const reference = useImageReferenceStore((state) => state.reference);
  const clearReference = useImageReferenceStore(
    (state) => state.clearReference,
  );
  const selectedModelId = useImageReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const clearSelectedModel = useImageReferenceStore(
    (state) => state.clearSelectedModel,
  );
  const activeModel = getActiveModel({ selectedModelId, uploadedModel });
  const top = useImageReferenceStore((state) => state.top);
  const bottom = useImageReferenceStore((state) => state.bottom);
  const clearGarmentFront = useImageReferenceStore(
    (state) => state.clearGarmentFront,
  );
  const clearGarmentBack = useImageReferenceStore(
    (state) => state.clearGarmentBack,
  );
  const hasGeneratedResult = useImageReferenceStore(
    (state) => state.hasGeneratedResult,
  );
  const editorPanel = useImageReferenceStore((state) => state.editorPanel);
  const setEditorPanel = useImageReferenceStore(
    (state) => state.setEditorPanel,
  );
  const { isGenerating } = useImageReferenceMockGenerate();
  const showEdit = hasGeneratedResult && editorPanel === "result";

  function editSettings() {
    setEditorPanel("settings");
  }

  return (
    <div
      aria-busy={isGenerating}
      className={cn(
        "space-y-3 p-4 sm:p-5",
        isGenerating && "pointer-events-none opacity-50",
      )}
    >
      <p className="text-sm font-medium text-foreground">
        Items selected and uploaded
      </p>
      {reference ? (
        <SelectionCard
          label="Photo"
          name={reference.fileName}
          detail="Scene lock"
          action={showEdit ? "edit" : "clear"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={reference.previewUrl}
              alt={reference.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onEdit={editSettings}
          onClear={clearReference}
        />
      ) : null}
      {activeModel ? (
        <SelectionCard
          label="Model"
          name={activeModel.name}
          detail={
            activeModel.source === "upload" ? "Custom upload" : "Preset model"
          }
          action={showEdit ? "edit" : "clear"}
          image={
            activeModel.source === "upload" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeModel.imageUrl}
                alt={activeModel.name}
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <Image
                src={activeModel.imageUrl}
                alt={activeModel.name}
                fill
                sizes="64px"
                className="object-contain p-1"
              />
            )
          }
          onEdit={editSettings}
          onClear={clearSelectedModel}
        />
      ) : null}
      {top.front ? (
        <SelectionCard
          label="Top front"
          name={top.front.fileName}
          detail={top.front.confirmed ? "Ready" : "Not confirmed"}
          action={showEdit ? "edit" : "clear"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={top.front.previewUrl}
              alt={top.front.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onEdit={editSettings}
          onClear={() => clearGarmentFront("top")}
        />
      ) : null}
      {top.back ? (
        <SelectionCard
          label="Top back"
          name={top.back.fileName}
          detail="Optional"
          action={showEdit ? "edit" : "clear"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={top.back.previewUrl}
              alt={top.back.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onEdit={editSettings}
          onClear={() => clearGarmentBack("top")}
        />
      ) : null}
      {bottom.front ? (
        <SelectionCard
          label="Bottom front"
          name={bottom.front.fileName}
          detail={bottom.front.confirmed ? "Ready" : "Not confirmed"}
          action={showEdit ? "edit" : "clear"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bottom.front.previewUrl}
              alt={bottom.front.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onEdit={editSettings}
          onClear={() => clearGarmentFront("bottom")}
        />
      ) : null}
      {bottom.back ? (
        <SelectionCard
          label="Bottom back"
          name={bottom.back.fileName}
          detail="Optional"
          action={showEdit ? "edit" : "clear"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bottom.back.previewUrl}
              alt={bottom.back.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onEdit={editSettings}
          onClear={() => clearGarmentBack("bottom")}
        />
      ) : null}
    </div>
  );
}

function SelectionCard({
  label,
  name,
  detail,
  image,
  action,
  onEdit,
  onClear,
}: {
  label: string;
  name: string;
  detail: string;
  image: ReactNode;
  action: "edit" | "clear";
  onEdit: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-surface px-4 py-2 shadow-sm">
      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-hover">
        {image}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        <p className="text-xs text-muted">{detail}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={action === "edit" ? onEdit : onClear}
        className="shrink-0"
      >
        {action === "edit" ? "Edit" : "Clear"}
      </Button>
    </div>
  );
}
