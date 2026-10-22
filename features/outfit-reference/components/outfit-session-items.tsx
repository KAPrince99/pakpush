"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getActiveModel } from "@/features/models/get-active-model";
import { useOutfitReferenceStore } from "@/features/outfit-reference/store/outfit-reference-store";

export function OutfitSessionItems() {
  const reference = useOutfitReferenceStore((state) => state.reference);
  const clearReference = useOutfitReferenceStore(
    (state) => state.clearReference,
  );
  const selectedModelId = useOutfitReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useOutfitReferenceStore((state) => state.uploadedModel);
  const clearSelectedModel = useOutfitReferenceStore(
    (state) => state.clearSelectedModel,
  );
  const activeModel = getActiveModel({ selectedModelId, uploadedModel });
  const top = useOutfitReferenceStore((state) => state.top);
  const bottom = useOutfitReferenceStore((state) => state.bottom);
  const clearGarmentFront = useOutfitReferenceStore(
    (state) => state.clearGarmentFront,
  );
  const clearGarmentBack = useOutfitReferenceStore(
    (state) => state.clearGarmentBack,
  );

  return (
    <div className="space-y-3 p-4 sm:p-5">
      <p className="text-sm font-medium text-foreground">
        Items selected and uploaded
      </p>
      {reference ? (
        <SelectionCard
          label="Photo"
          name={reference.fileName}
          detail="Scene lock"
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={reference.previewUrl}
              alt={reference.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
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
          onClear={clearSelectedModel}
        />
      ) : null}
      {top.front ? (
        <SelectionCard
          label="Top front"
          name={top.front.fileName}
          detail={top.front.confirmed ? "Ready" : "Not confirmed"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={top.front.previewUrl}
              alt={top.front.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onClear={() => clearGarmentFront("top")}
        />
      ) : null}
      {top.back ? (
        <SelectionCard
          label="Top back"
          name={top.back.fileName}
          detail="Optional"
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={top.back.previewUrl}
              alt={top.back.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onClear={() => clearGarmentBack("top")}
        />
      ) : null}
      {bottom.front ? (
        <SelectionCard
          label="Bottom front"
          name={bottom.front.fileName}
          detail={bottom.front.confirmed ? "Ready" : "Not confirmed"}
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bottom.front.previewUrl}
              alt={bottom.front.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
          onClear={() => clearGarmentFront("bottom")}
        />
      ) : null}
      {bottom.back ? (
        <SelectionCard
          label="Bottom back"
          name={bottom.back.fileName}
          detail="Optional"
          image={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bottom.back.previewUrl}
              alt={bottom.back.fileName}
              className="h-full w-full object-contain p-1"
            />
          }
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
  onClear,
}: {
  label: string;
  name: string;
  detail: string;
  image: ReactNode;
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
      <Button variant="ghost" size="sm" onClick={onClear} className="shrink-0">
        Clear
      </Button>
    </div>
  );
}
