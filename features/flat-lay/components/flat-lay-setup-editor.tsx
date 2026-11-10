"use client";

import { memo, useEffect } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FlatLayOutputModeChoice } from "@/features/flat-lay/components/flat-lay-output-mode-choice";
import { FlatLayProductUploader } from "@/features/flat-lay/components/flat-lay-product-uploader";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { StudioGenerationNote } from "@/features/studio-shell/components/studio-generation-note";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

const SECTION_ID = {
  product: "flat-lay-editor-product",
  background: "flat-lay-editor-background",
} as const;

export const FlatLaySetupEditor = memo(function FlatLaySetupEditor() {
  const settingsSection = useFlatLayStore((state) => state.settingsSection);
  const settingsScrollId = useFlatLayStore((state) => state.settingsScrollId);
  const generationNote = useFlatLayStore((state) => state.generationNote);
  const setGenerationNote = useFlatLayStore((state) => state.setGenerationNote);
  const backgroundChosen = useFlatLayStore((state) => state.backgroundChosen);
  const openBackgroundSheet = useFlatLayStore(
    (state) => state.openBackgroundSheet,
  );
  const { isGenerating } = useFlatLayStudioGenerate();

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
    <div className="space-y-4">
      <div id={SECTION_ID.product} className="space-y-4">
        <FlatLayProductUploader disabled={isGenerating} />
        <FlatLayOutputModeChoice />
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
        id="flat-lay-generation-note"
        value={generationNote}
        disabled={isGenerating}
        onChange={setGenerationNote}
      />
    </div>
  );
});
