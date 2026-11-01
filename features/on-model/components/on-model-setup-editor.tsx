"use client";

import { memo, useEffect } from "react";
import { OnModelGarmentSlot } from "@/features/on-model/components/on-model-garment-slot";
import { OnModelModelPanel } from "@/features/on-model/components/on-model-model-panel";
import { OnModelOutputChoiceControl } from "@/features/on-model/components/on-model-output-choice";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";

const SECTION_ID = {
  model: "on-model-editor-model",
  top: "on-model-editor-top",
  bottom: "on-model-editor-bottom",
} as const;

export const OnModelSetupEditor = memo(function OnModelSetupEditor() {
  const settingsSection = useOnModelStore((state) => state.settingsSection);
  const settingsScrollId = useOnModelStore((state) => state.settingsScrollId);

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
        <OnModelModelPanel />
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium text-foreground">Garments</p>
          <p className="mt-1 text-xs text-muted">
            Add a front for the top and the bottom. Back views are optional.
          </p>
        </div>
        <div id={SECTION_ID.top}>
          <OnModelGarmentSlot kind="top" />
        </div>
        <div id={SECTION_ID.bottom}>
          <OnModelGarmentSlot kind="bottom" />
        </div>
      </div>
      <OnModelOutputChoiceControl />
    </>
  );
});
