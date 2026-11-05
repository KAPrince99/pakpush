"use client";

import { memo } from "react";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { OnModelGarmentKind } from "@/features/on-model/types";
import { StudioGarmentTrigger } from "@/features/studio-shell/components/studio-garment-trigger";

export const OnModelGarmentTrigger = memo(function OnModelGarmentTrigger({
  kind,
  disabled = false,
}: {
  kind: OnModelGarmentKind;
  disabled?: boolean;
}) {
  const views = useOnModelStore((state) => state[kind]);
  const openGarmentSheet = useOnModelStore((state) => state.openGarmentSheet);

  return (
    <StudioGarmentTrigger
      kind={kind}
      views={views}
      disabled={disabled}
      onOpen={() => openGarmentSheet(kind)}
    />
  );
});
