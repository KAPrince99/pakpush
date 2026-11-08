"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ClothingTopConfirm } from "@/features/studio/components/clothing-top-confirm";
import { ClothingUploadZone } from "@/features/studio/components/clothing-upload-zone";
import { CLOTHING_STEP_DESCRIPTION } from "@/features/studio/clothing-guardrails";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import { useStudioStore } from "@/features/studio/store/studio-store";

export function ClothingStepPanel() {
  const uploadedClothing = useStudioStore((state) => state.uploadedClothing);
  const confirmUploadedClothing = useStudioStore(
    (state) => state.confirmUploadedClothing,
  );
  const clearUploadedClothing = useStudioStore(
    (state) => state.clearUploadedClothing,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top</CardTitle>
        <CardDescription>{CLOTHING_STEP_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {uploadedClothing ? (
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[180px] overflow-hidden rounded-xl bg-hover">
            <AppImage
              src={uploadedClothing.previewUrl}
              alt={uploadedClothing.fileName}
              fill
              sizes="180px"
              className="object-contain p-1"
            />
          </div>
        ) : null}
        {uploadedClothing ? (
          <ClothingTopConfirm
            confirmed={uploadedClothing.confirmedTop}
            onConfirm={confirmUploadedClothing}
            onChooseDifferent={clearUploadedClothing}
          />
        ) : null}
        <ClothingUploadZone />
        {uploadedClothing ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={clearUploadedClothing}
            className="w-full"
          >
            Remove top
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
