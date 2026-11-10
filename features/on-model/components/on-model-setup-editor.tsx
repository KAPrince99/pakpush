"use client";

import { memo, useEffect } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OnModelGarmentTrigger } from "@/features/on-model/components/on-model-garment-trigger";
import { OnModelOutputChoiceControl } from "@/features/on-model/components/on-model-output-choice";
import { openOnModelGarmentPicker } from "@/features/on-model/open-garment-picker";
import {
  selectHasActiveModel,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import { StudioActionTrigger } from "@/features/studio-shell/components/studio-action-trigger";
import { StudioGenerationNote } from "@/features/studio-shell/components/studio-generation-note";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

const SECTION_ID = {
  model: "on-model-editor-model",
  top: "on-model-editor-top",
  bottom: "on-model-editor-bottom",
  photos: "on-model-editor-photos",
  background: "on-model-editor-background",
} as const;

export const OnModelSetupEditor = memo(function OnModelSetupEditor() {
  const settingsSection = useOnModelStore((state) => state.settingsSection);
  const settingsScrollId = useOnModelStore((state) => state.settingsScrollId);
  const hasModel = useOnModelStore(selectHasActiveModel);
  const generationNote = useOnModelStore((state) => state.generationNote);
  const setGenerationNote = useOnModelStore((state) => state.setGenerationNote);
  const backgroundChosen = useOnModelStore((state) => state.backgroundChosen);
  const openBackgroundSheet = useOnModelStore(
    (state) => state.openBackgroundSheet,
  );
  const openModelSheet = useOnModelStore((state) => state.openModelSheet);
  const { isGenerating } = useOnModelStudioGenerate();

  useEffect(() => {
    if (!settingsSection) {
      return;
    }

    if (settingsSection === "model") {
      openModelSheet();
      return;
    }

    if (settingsSection === "top" || settingsSection === "bottom") {
      openOnModelGarmentPicker(settingsSection);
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
  }, [openModelSheet, settingsScrollId, settingsSection]);

  return (
    <>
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
          <OnModelGarmentTrigger kind="top" disabled={isGenerating} />
        </div>
        <div id={SECTION_ID.bottom}>
          <OnModelGarmentTrigger kind="bottom" disabled={isGenerating} />
        </div>
      </div>

      <div id={SECTION_ID.photos}>
        <OnModelOutputChoiceControl />
      </div>

      <Button
        id={SECTION_ID.background}
        type="button"
        variant="secondary"
        className={
          backgroundChosen
            ? "h-12 w-full justify-center gap-2 rounded-xl border-link bg-background text-sm hover:bg-hover"
            : "h-12 w-full justify-center gap-2 rounded-xl bg-background text-sm hover:bg-hover"
        }
        disabled={isGenerating}
        onClick={openBackgroundSheet}
      >
        <span>Select Background</span>
        {backgroundChosen ? (
          <Check
            aria-hidden="true"
            strokeWidth={2.5}
            className="h-4 w-4 text-link"
          />
        ) : null}
      </Button>

      <StudioGenerationNote
        id="on-model-generation-note"
        value={generationNote}
        disabled={isGenerating}
        onChange={setGenerationNote}
      />
    </>
  );
});
