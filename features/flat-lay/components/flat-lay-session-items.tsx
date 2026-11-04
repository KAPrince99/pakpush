"use client";

import { memo, useCallback, useMemo } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { StudioSelectionCard } from "@/features/studio-shell/components/studio-selection-card";
import { StudioSessionList } from "@/features/studio-shell/components/studio-session-list";
import { StudioSessionThumb } from "@/features/studio-shell/components/studio-session-thumb";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

export const FlatLaySessionItems = memo(function FlatLaySessionItems() {
  const product = useFlatLayStore((state) => state.top.front);
  const clearGarmentFront = useFlatLayStore((state) => state.clearGarmentFront);
  const editSettingsSection = useFlatLayStore(
    (state) => state.editSettingsSection,
  );
  const { hasGeneratedResult, isGenerating } = useFlatLayStudioGenerate();
  const showEdit = hasGeneratedResult;
  const editProduct = useCallback(() => {
    editSettingsSection("product");
  }, [editSettingsSection]);
  const clearProduct = useCallback(() => {
    clearGarmentFront("top");
  }, [clearGarmentFront]);
  const productImage = useMemo(
    () =>
      product ? (
        <StudioSessionThumb src={product.previewUrl} alt={product.fileName} />
      ) : null,
    [product],
  );

  return (
    <StudioSessionList isGenerating={isGenerating}>
      {product && productImage ? (
        <StudioSelectionCard
          label="Product"
          name={product.fileName}
          detail={product.confirmed ? "Ready" : "Not confirmed"}
          action={showEdit ? "edit" : "clear"}
          image={productImage}
          onEdit={editProduct}
          onClear={clearProduct}
        />
      ) : null}
    </StudioSessionList>
  );
});
