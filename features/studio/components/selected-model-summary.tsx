"use client";

import Image from "next/image";
import { getActiveModel } from "@/features/models/get-active-model";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { Button } from "@/components/ui/button";

export function SelectedModelSummary() {
  const selectedModelId = useStudioStore((state) => state.selectedModelId);
  const uploadedModel = useStudioStore((state) => state.uploadedModel);
  const clearSelectedModel = useStudioStore((state) => state.clearSelectedModel);

  const activeModel = getActiveModel({ selectedModelId, uploadedModel });

  if (!activeModel) {
    return null;
  }

  const isUpload = activeModel.source === "upload";

  return (
    <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white dark:bg-zinc-950">
        {isUpload ? (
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
            sizes="56px"
            className="object-contain p-1"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {activeModel.name}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {isUpload ? "Uploaded model" : "Preset model"}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={clearSelectedModel}
        className="shrink-0"
      >
        Clear
      </Button>
    </div>
  );
}
