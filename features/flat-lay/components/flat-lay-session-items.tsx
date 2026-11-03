"use client";

import { memo, useCallback, useMemo } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { StudioSelectionCard } from "@/features/studio-shell/components/studio-selection-card";
import { StudioSessionList } from "@/features/studio-shell/components/studio-session-list";

const THUMB_CLASS = "h-full w-full object-contain p-1";

function thumb(src: string, alt: string) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={THUMB_CLASS} />
  );
}

export const FlatLaySessionItems = memo(function FlatLaySessionItems() {
  const product = useFlatLayStore((state) => state.top.front);
  const clearGarmentFront = useFlatLayStore((state) => state.clearGarmentFront);
  const hasGeneratedResult = useFlatLayStore(
    (state) => state.hasGeneratedResult,
  );
  const editSettingsSection = useFlatLayStore(
    (state) => state.editSettingsSection,
  );
  const isGenerating = useFlatLayStore(
    (state) => state.generationStatus === "processing",
  );
  const showEdit = hasGeneratedResult;
  const editProduct = useCallback(() => {
    editSettingsSection("product");
  }, [editSettingsSection]);
  const clearProduct = useCallback(() => {
    clearGarmentFront("top");
  }, [clearGarmentFront]);
  const productImage = useMemo(
    () =>
      product ? thumb(product.previewUrl, product.fileName) : null,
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
