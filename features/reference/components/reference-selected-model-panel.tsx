"use client";

import Image from "next/image";
import { getActiveModel } from "@/features/models/get-active-model";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";

export function ReferenceSelectedModelPanel() {
  const selectedModelId = useReferenceStore((state) => state.selectedModelId);
  const uploadedModel = useReferenceStore((state) => state.uploadedModel);
  const clearSelectedModel = useReferenceStore(
    (state) => state.clearSelectedModel,
  );

  const activeModel = getActiveModel({ selectedModelId, uploadedModel });
  const UserIcon = studioIcons.user;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Selected model</CardTitle>
        <CardDescription>
          {activeModel
            ? "This avatar replaces the person in your reference."
            : "Choose a model from the Model step."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {activeModel ? (
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[180px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
              {activeModel.source === "upload" ? (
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
                  sizes="180px"
                  className="object-contain p-1"
                />
              )}
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {activeModel.name}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {activeModel.source === "upload"
                  ? "Uploaded model"
                  : "Preset model"}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={clearSelectedModel}
              className="w-full"
            >
              Clear selection
            </Button>
          </div>
        ) : (
          <StudioEmptyState
            icon={<UserIcon />}
            title="No model selected"
            description="Select a preset model or upload your own portrait."
            className="py-8"
          />
        )}
      </CardContent>
    </Card>
  );
}
