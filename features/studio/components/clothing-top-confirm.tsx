"use client";

import { Button } from "@/components/ui/button";
import {
  CLOTHING_CONFIRM_ACCEPT,
  CLOTHING_CONFIRM_DETAIL,
  CLOTHING_CONFIRM_QUESTION,
  CLOTHING_CONFIRM_REJECT,
  CLOTHING_CONFIRMED_HINT,
} from "@/features/studio/clothing-guardrails";

type ClothingTopConfirmProps = {
  confirmed: boolean;
  onConfirm: () => void;
  onChooseDifferent: () => void;
};

export function ClothingTopConfirm({
  confirmed,
  onConfirm,
  onChooseDifferent,
}: ClothingTopConfirmProps) {
  if (confirmed) {
    return (
      <p className="text-center text-xs text-muted">
        {CLOTHING_CONFIRMED_HINT}
      </p>
    );
  }

  return (
    <div className="w-full max-w-md space-y-3 rounded-xl border border-border bg-hover p-4">
      <p className="text-sm font-medium text-foreground">
        {CLOTHING_CONFIRM_QUESTION}
      </p>
      <p className="text-xs text-muted">
        {CLOTHING_CONFIRM_DETAIL}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" size="sm" className="flex-1" onClick={onConfirm}>
          {CLOTHING_CONFIRM_ACCEPT}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="flex-1"
          onClick={onChooseDifferent}
        >
          {CLOTHING_CONFIRM_REJECT}
        </Button>
      </div>
    </div>
  );
}
