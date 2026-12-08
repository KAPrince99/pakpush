"use client";

import { memo, useEffect } from "react";
import { VirtualTryOnPhotoUploader } from "@/features/virtual-try-on/components/virtual-try-on-photo-uploader";
import {
  selectHasPersonPhoto,
  selectHasProduct,
  useVirtualTryOnStore,
} from "@/features/virtual-try-on/store/virtual-try-on-store";
import { StudioActionTrigger } from "@/features/studio-shell/components/studio-action-trigger";
import { StudioGenerationNote } from "@/features/studio-shell/components/studio-generation-note";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

const SECTION_ID = {
  photo: "virtual-try-on-editor-photo",
  product: "virtual-try-on-editor-product",
} as const;

export const VirtualTryOnSetupEditor = memo(function VirtualTryOnSetupEditor() {
  const settingsSection = useVirtualTryOnStore(
    (state) => state.settingsSection,
  );
  const settingsScrollId = useVirtualTryOnStore(
    (state) => state.settingsScrollId,
  );
  const generationNote = useVirtualTryOnStore(
    (state) => state.generationNote,
  );
  const setGenerationNote = useVirtualTryOnStore(
    (state) => state.setGenerationNote,
  );
  const hasPhoto = useVirtualTryOnStore(selectHasPersonPhoto);
  const hasProduct = useVirtualTryOnStore(selectHasProduct);
  const openProductSheet = useVirtualTryOnStore(
    (state) => state.openProductSheet,
  );
  const { isGenerating } = useVirtualTryOnStudioGenerate();

  useEffect(() => {
    if (!settingsSection) {
      return;
    }

    if (settingsSection === "product") {
      openProductSheet();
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

    const topOffset =
      target.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop;
    scroller.scrollTo({ top: topOffset, behavior: "smooth" });
  }, [openProductSheet, settingsScrollId, settingsSection]);

  return (
    <>
      <div id={SECTION_ID.photo}>
        <VirtualTryOnPhotoUploader />
        {!hasPhoto ? (
          <p className="mt-1.5 text-xs text-muted">
            A clear front-facing photo of the person who will wear the glasses.
          </p>
        ) : null}
      </div>

      <div id={SECTION_ID.product}>
        <StudioActionTrigger
          label="Choose glasses"
          ready={hasProduct}
          disabled={isGenerating}
          onClick={openProductSheet}
        />
      </div>

      <StudioGenerationNote
        id="virtual-try-on-generation-note"
        value={generationNote}
        disabled={isGenerating}
        onChange={setGenerationNote}
      />
    </>
  );
});
