"use client";

import { IMAGE_REFERENCE_MOCK_GENERATION_MS } from "@/features/image-reference/constants";
import { StudioGenerateButton } from "@/features/studio-shell/components/studio-generate-button";
import type { StudioGenerateStage } from "@/features/studio-shell/generate-fill";

type ImageReferenceGenerateButtonProps = {
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  startedAt: number | null;
  stage?: StudioGenerateStage;
  onClick: () => void;
};

export function ImageReferenceGenerateButton({
  canStart,
  isGenerating,
  isRegenerate,
  label,
  startedAt,
  stage = "generating",
  onClick,
}: ImageReferenceGenerateButtonProps) {
  return (
    <StudioGenerateButton
      canStart={canStart}
      isGenerating={isGenerating}
      isRegenerate={isRegenerate}
      label={label}
      startedAt={startedAt}
      durationMs={IMAGE_REFERENCE_MOCK_GENERATION_MS}
      stage={stage}
      onClick={onClick}
    />
  );
}
