"use client";

import { memo, useCallback, useMemo } from "react";
import { getActiveProduct } from "@/features/products/get-active-product";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { StudioSelectionCard } from "@/features/studio-shell/components/studio-selection-card";
import { StudioSessionList } from "@/features/studio-shell/components/studio-session-list";
import { StudioSessionThumb } from "@/features/studio-shell/components/studio-session-thumb";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

export const VirtualTryOnSessionItems = memo(
  function VirtualTryOnSessionItems() {
    const personPhoto = useVirtualTryOnStore((state) => state.personPhoto);
    const clearPersonPhoto = useVirtualTryOnStore(
      (state) => state.clearPersonPhoto,
    );
    const selectedProductId = useVirtualTryOnStore(
      (state) => state.selectedProductId,
    );
    const uploadedProduct = useVirtualTryOnStore(
      (state) => state.uploadedProduct,
    );
    const clearSelectedProduct = useVirtualTryOnStore(
      (state) => state.clearSelectedProduct,
    );
    const editSettingsSection = useVirtualTryOnStore(
      (state) => state.editSettingsSection,
    );
    const { hasGeneratedResult, isGenerating } =
      useVirtualTryOnStudioGenerate();
    const showEdit = hasGeneratedResult;
    const editPhoto = useCallback(() => {
      editSettingsSection("photo");
    }, [editSettingsSection]);
    const editProduct = useCallback(() => {
      editSettingsSection("product");
    }, [editSettingsSection]);
    const photoCard = useMemo(() => {
      if (!personPhoto) {
        return null;
      }

      return {
        name: personPhoto.fileName,
        detail: "Photo to try on",
        image: (
          <StudioSessionThumb
            src={personPhoto.previewUrl}
            alt={personPhoto.fileName}
          />
        ),
      };
    }, [personPhoto]);
    const productCard = useMemo(() => {
      const activeProduct = getActiveProduct({
        selectedProductId,
        uploadedProduct,
      });

      if (!activeProduct) {
        return null;
      }

      return {
        name: activeProduct.name,
        detail:
          activeProduct.source === "upload"
            ? (activeProduct.fileName ?? "Custom upload")
            : activeProduct.color,
        image:
          activeProduct.source === "upload" ? (
            <StudioSessionThumb
              src={activeProduct.imageUrl}
              alt={activeProduct.name}
            />
          ) : (
            <StudioImage
              src={activeProduct.imageUrl}
              alt={activeProduct.name}
              fill
              sizes="64px"
              className="object-contain p-1"
            />
          ),
      };
    }, [selectedProductId, uploadedProduct]);

    return (
      <StudioSessionList
        id="virtual-try-on-session-items"
        isGenerating={isGenerating}
      >
        {photoCard ? (
          <StudioSelectionCard
            label="Photo"
            name={photoCard.name}
            detail={photoCard.detail}
            action={showEdit ? "edit" : "clear"}
            image={photoCard.image}
            onEdit={editPhoto}
            onClear={clearPersonPhoto}
          />
        ) : null}
        {productCard ? (
          <StudioSelectionCard
            label="Glasses"
            name={productCard.name}
            detail={productCard.detail}
            action={showEdit ? "edit" : "clear"}
            image={productCard.image}
            onEdit={editProduct}
            onClear={clearSelectedProduct}
          />
        ) : null}
      </StudioSessionList>
    );
  },
);
