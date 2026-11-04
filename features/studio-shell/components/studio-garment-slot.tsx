"use client";

import { memo } from "react";
import { StudioGarmentAngleBox } from "@/features/studio-shell/components/studio-garment-angle-box";
import type {
  StudioGarmentKind,
  StudioGarmentViews,
} from "@/features/studio-shell/types";
import type { UploadedModel } from "@/features/models/types";

const SLOT_LABEL: Record<StudioGarmentKind, string> = {
  top: "Top",
  bottom: "Bottom",
};

export const StudioGarmentSlot = memo(function StudioGarmentSlot({
  kind,
  views,
  onFrontFile,
  onBackFile,
  onFrontClear,
  onBackClear,
}: {
  kind: StudioGarmentKind;
  views: StudioGarmentViews;
  onFrontFile: (file: UploadedModel) => void;
  onBackFile: (file: UploadedModel) => void;
  onFrontClear: () => void;
  onBackClear: () => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{SLOT_LABEL[kind]}</p>
      <div className="grid grid-cols-2 gap-2">
        <StudioGarmentAngleBox
          label="Front"
          photo={views.front}
          onFile={onFrontFile}
          onClear={onFrontClear}
        />
        <StudioGarmentAngleBox
          label="Back"
          optional
          photo={views.back}
          onFile={onBackFile}
          onClear={onBackClear}
        />
      </div>
    </div>
  );
});
