"use client";

import { memo } from "react";
import { StudioActionTrigger } from "@/features/studio-shell/components/studio-action-trigger";
import type {
  StudioGarmentKind,
  StudioGarmentViews,
} from "@/features/studio-shell/types";

const TITLES: Record<StudioGarmentKind, string> = {
  top: "Top garment",
  bottom: "Bottom garment",
};

export function hasStudioGarmentPhoto(views: StudioGarmentViews) {
  return Boolean(views.front?.confirmed || views.back);
}

export const StudioGarmentTrigger = memo(function StudioGarmentTrigger({
  kind,
  views,
  disabled = false,
  onOpen,
}: {
  kind: StudioGarmentKind;
  views: StudioGarmentViews;
  disabled?: boolean;
  onOpen: () => void;
}) {
  return (
    <StudioActionTrigger
      label={TITLES[kind]}
      ready={hasStudioGarmentPhoto(views)}
      disabled={disabled}
      onClick={onOpen}
    />
  );
});
