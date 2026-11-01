"use client";

import { StudioGenerateButton } from "@/features/studio-shell/components/studio-generate-button";

type ImageReferenceGenerateButtonProps = {
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  onClick: () => void;
};

export function ImageReferenceGenerateButton({
  canStart,
  isGenerating,
  isRegenerate,
  label,
  onClick,
}: ImageReferenceGenerateButtonProps) {
  return (
    <StudioGenerateButton
      canStart={canStart}
      isGenerating={isGenerating}
      isRegenerate={isRegenerate}
      label={label}
      onClick={onClick}
    />
  );
}
