"use client";

import { memo, useEffect } from "react";
import { FlatLayProductSlot } from "@/features/flat-lay/components/flat-lay-product-slot";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";

const SECTION_ID = {
  product: "flat-lay-editor-product",
} as const;

export const FlatLaySetupEditor = memo(function FlatLaySetupEditor() {
  const settingsSection = useFlatLayStore((state) => state.settingsSection);
  const settingsScrollId = useFlatLayStore((state) => state.settingsScrollId);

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
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-foreground">Product photo</p>
        <p className="mt-1 text-xs text-muted">
          Turn your product photos into professional product images.
        </p>
      </div>
      <div id={SECTION_ID.product}>
        <FlatLayProductSlot />
      </div>
    </div>
  );
});
