"use client";

import { memo, useEffect } from "react";
import { ImageReferenceGarmentSlot } from "@/features/image-reference/components/image-reference-garment-slot";
import { ImageReferenceModelPanel } from "@/features/image-reference/components/image-reference-model-panel";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";

const SECTION_ID = {
  model: "image-reference-editor-model",
  top: "image-reference-editor-top",
  bottom: "image-reference-editor-bottom",
} as const;

export const ImageReferenceSetupEditor = memo(function ImageReferenceSetupEditor() {
  const settingsSection = useImageReferenceStore(
    (state) => state.settingsSection,
  );
  const settingsScrollId = useImageReferenceStore(
    (state) => state.settingsScrollId,
  );

  useEffect(() => {
    if (!settingsSection) {
      return;
    }

    const target = document.getElementById(SECTION_ID[settingsSection]);
    if (!target) {
      return;
    }

    const scroller = target.closest("[data-studio-editor-scroll]");
    if (!(scroller instanceof HTMLElement)) {
      target.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }

    const top =
      target.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop;
    scroller.scrollTo({ top, behavior: "smooth" });
  }, [settingsScrollId, settingsSection]);

  return (
    <>
      <div id={SECTION_ID.model}>
        <ImageReferenceModelPanel />
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium text-foreground">Garments</p>
          <p className="mt-1 text-xs text-muted">
            Add a front for a top, a bottom, or both. Back views are optional.
          </p>
        </div>
        <div id={SECTION_ID.top}>
          <ImageReferenceGarmentSlot kind="top" />
        </div>
        <div id={SECTION_ID.bottom}>
          <ImageReferenceGarmentSlot kind="bottom" />
        </div>
      </div>
    </>
  );
});
