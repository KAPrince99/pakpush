"use client";

import { memo, useEffect } from "react";
import { ImageReferenceUploader } from "@/features/image-reference/components/image-reference-uploader";
import {
  selectHasActiveModel,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import { StudioActionTrigger } from "@/features/studio-shell/components/studio-action-trigger";
import { StudioGarmentTrigger } from "@/features/studio-shell/components/studio-garment-trigger";
import { StudioGenerationNote } from "@/features/studio-shell/components/studio-generation-note";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

const SECTION_ID = {
  reference: "image-reference-editor-reference",
  model: "image-reference-editor-model",
  top: "image-reference-editor-top",
  bottom: "image-reference-editor-bottom",
} as const;

export const ImageReferenceSetupEditor = memo(
  function ImageReferenceSetupEditor() {
    const settingsSection = useImageReferenceStore(
      (state) => state.settingsSection,
    );
    const settingsScrollId = useImageReferenceStore(
      (state) => state.settingsScrollId,
    );
    const generationNote = useImageReferenceStore(
      (state) => state.generationNote,
    );
    const setGenerationNote = useImageReferenceStore(
      (state) => state.setGenerationNote,
    );
    const hasModel = useImageReferenceStore(selectHasActiveModel);
    const top = useImageReferenceStore((state) => state.top);
    const bottom = useImageReferenceStore((state) => state.bottom);
    const openModelSheet = useImageReferenceStore(
      (state) => state.openModelSheet,
    );
    const openGarmentSheet = useImageReferenceStore(
      (state) => state.openGarmentSheet,
    );
    const { isGenerating } = useImageReferenceStudioGenerate();

    useEffect(() => {
      if (!settingsSection) {
        return;
      }

      if (settingsSection === "model") {
        openModelSheet();
        return;
      }

      if (settingsSection === "top" || settingsSection === "bottom") {
        openGarmentSheet(settingsSection);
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
    }, [openGarmentSheet, openModelSheet, settingsScrollId, settingsSection]);

    return (
      <>
        <div id={SECTION_ID.reference}>
          <ImageReferenceUploader />
        </div>

        <div id={SECTION_ID.model}>
          <StudioActionTrigger
            label="Choose model"
            ready={hasModel}
            disabled={isGenerating}
            onClick={openModelSheet}
          />
        </div>

        <div className="space-y-3">
          <div id={SECTION_ID.top}>
            <StudioGarmentTrigger
              kind="top"
              views={top}
              disabled={isGenerating}
              onOpen={() => openGarmentSheet("top")}
            />
          </div>
          <div id={SECTION_ID.bottom}>
            <StudioGarmentTrigger
              kind="bottom"
              views={bottom}
              disabled={isGenerating}
              onOpen={() => openGarmentSheet("bottom")}
            />
          </div>
        </div>

        <StudioGenerationNote
          id="image-reference-generation-note"
          value={generationNote}
          disabled={isGenerating}
          onChange={setGenerationNote}
        />
      </>
    );
  },
);
