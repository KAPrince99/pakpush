"use client";

import { memo, useCallback } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { getStudioBackgroundPresetMeta } from "@/features/studio-shell/generation-options";
import { StudioSelectionCard } from "@/features/studio-shell/components/studio-selection-card";
import { StudioSessionList } from "@/features/studio-shell/components/studio-session-list";
import { StudioSessionThumb } from "@/features/studio-shell/components/studio-session-thumb";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";
import { cn } from "@/lib/utils";

export const FlatLaySessionItems = memo(function FlatLaySessionItems() {
  const productPhotos = useFlatLayStore((state) => state.productPhotos);
  const removeProductPhoto = useFlatLayStore(
    (state) => state.removeProductPhoto,
  );
  const backgroundPreset = useFlatLayStore((state) => state.backgroundPreset);
  const clearBackgroundPreset = useFlatLayStore(
    (state) => state.clearBackgroundPreset,
  );
  const openBackgroundSheet = useFlatLayStore(
    (state) => state.openBackgroundSheet,
  );
  const editSettingsSection = useFlatLayStore(
    (state) => state.editSettingsSection,
  );
  const { hasGeneratedResult, isGenerating } = useFlatLayStudioGenerate();
  const showEdit = hasGeneratedResult;
  const backgroundMeta = getStudioBackgroundPresetMeta(backgroundPreset);

  const editProduct = useCallback(() => {
    editSettingsSection("product");
  }, [editSettingsSection]);

  const clearBackground = useCallback(() => {
    clearBackgroundPreset();
  }, [clearBackgroundPreset]);

  return (
    <StudioSessionList
      id="flat-lay-session-items"
      isGenerating={isGenerating}
    >
      {productPhotos.map((photo, index) => {
        const label =
          productPhotos.length > 1 ? `Product ${index + 1}` : "Product";

        return (
          <StudioSelectionCard
            key={photo.id}
            label={label}
            name={photo.fileName}
            detail={photo.confirmed ? "Ready" : "Not confirmed"}
            action={showEdit ? "edit" : "clear"}
            image={
              <StudioSessionThumb
                src={photo.previewUrl}
                alt={photo.fileName}
              />
            }
            onEdit={editProduct}
            onClear={() => removeProductPhoto(photo.id)}
          />
        );
      })}

      <StudioSelectionCard
        label="Background"
        name={backgroundMeta.label}
        detail="Studio backdrop"
        action={showEdit ? "edit" : "clear"}
        image={
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 border border-border",
              backgroundPreset === "white" && "border-border",
            )}
            style={{ backgroundColor: backgroundMeta.swatch }}
          />
        }
        onEdit={openBackgroundSheet}
        onClear={clearBackground}
      />
    </StudioSessionList>
  );
});
