"use client";

import { IMAGE_REFERENCE_MOCK_GENERATION_MS } from "@/features/image-reference/constants";
import { StudioGenerateButton } from "@/features/studio-shell/components/studio-generate-button";

type ImageReferenceGenerateButtonProps = {
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  startedAt: number | null;
  onClick: () => void;
};

export function ImageReferenceGenerateButton({
  canStart,
  isGenerating,
  isRegenerate,
  label,
  startedAt,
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
      onClick={onClick}
    />
  );
}
