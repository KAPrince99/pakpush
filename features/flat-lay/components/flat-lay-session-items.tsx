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
  const top = useFlatLayStore((state) => state.top);
  const clearGarmentFront = useFlatLayStore((state) => state.clearGarmentFront);
  const clearGarmentBack = useFlatLayStore((state) => state.clearGarmentBack);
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
  const editTop = useCallback(() => {
    editSettingsSection("top");
  }, [editSettingsSection]);
  const clearTopFront = useCallback(() => {
    clearGarmentFront("top");
  }, [clearGarmentFront]);
  const clearTopBack = useCallback(() => {
    clearGarmentBack("top");
  }, [clearGarmentBack]);
  const topFrontImage = useMemo(
    () => (top.front ? thumb(top.front.previewUrl, top.front.fileName) : null),
    [top.front],
  );
  const topBackImage = useMemo(
    () => (top.back ? thumb(top.back.previewUrl, top.back.fileName) : null),
    [top.back],
  );

  return (
    <StudioSessionList isGenerating={isGenerating}>
      {top.front && topFrontImage ? (
        <StudioSelectionCard
          label="Top front"
          name={top.front.fileName}
          detail={top.front.confirmed ? "Ready" : "Not confirmed"}
          action={showEdit ? "edit" : "clear"}
          image={topFrontImage}
          onEdit={editTop}
          onClear={clearTopFront}
        />
      ) : null}
      {top.back && topBackImage ? (
        <StudioSelectionCard
          label="Top back"
          name={top.back.fileName}
          detail="Optional"
          action={showEdit ? "edit" : "clear"}
          image={topBackImage}
          onEdit={editTop}
          onClear={clearTopBack}
        />
      ) : null}
    </StudioSessionList>
  );
});
