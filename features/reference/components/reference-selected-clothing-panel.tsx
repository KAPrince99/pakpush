"use client";

import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ClothingTopConfirm } from "@/features/studio/components/clothing-top-confirm";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { useReferenceStore } from "@/features/reference/store/reference-store";

export function ReferenceSelectedClothingPanel() {
  const uploadedClothing = useReferenceStore((state) => state.uploadedClothing);
  const clearUploadedClothing = useReferenceStore(
    (state) => state.clearUploadedClothing,
  );
  const confirmUploadedClothing = useReferenceStore(
    (state) => state.confirmUploadedClothing,
  );
  const setActiveStep = useReferenceStore((state) => state.setActiveStep);
  const ShirtIcon = studioIcons.shirt;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top</CardTitle>
        <CardDescription>
          {uploadedClothing
            ? "Only the shirt is replaced on the locked pose."
            : "Optional. Skip to keep the reference wardrobe."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {uploadedClothing ? (
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[200px] overflow-hidden rounded-xl bg-hover">
              <AppImage
                src={uploadedClothing.previewUrl}
                alt={uploadedClothing.fileName}
                fill
                sizes="200px"
                className="object-contain p-1"
              />
            </div>
            <div className="text-center">
              <p className="truncate text-sm font-medium text-foreground">
                {uploadedClothing.fileName}
              </p>
              <p className="text-xs text-muted">
                Uploaded top
              </p>
            </div>
            <ClothingTopConfirm
              confirmed={uploadedClothing.confirmedTop}
              onConfirm={confirmUploadedClothing}
              onChooseDifferent={clearUploadedClothing}
            />
            <div className="space-y-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveStep("clothing")}
                className="w-full"
              >
                Replace top
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearUploadedClothing}
                className="w-full"
              >
                Remove top
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <StudioEmptyState
              icon={<ShirtIcon />}
              title="No top uploaded"
              description="Skip to keep their clothes, or upload a shirt, tank, or hoodie on a flat lay or hanger."
              className="py-8"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setActiveStep("clothing")}
              className="w-full"
            >
              Upload a top
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
