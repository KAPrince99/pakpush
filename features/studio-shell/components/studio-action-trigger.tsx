"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export const StudioActionTrigger = memo(function StudioActionTrigger({
  label,
  ready = false,
  disabled = false,
  onClick,
}: {
  label: string;
  ready?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      className={
        ready
          ? "h-12 w-full justify-center gap-2 rounded-xl border-emerald-600 bg-background text-sm hover:bg-hover"
          : "h-12 w-full justify-center gap-2 rounded-xl bg-background text-sm hover:bg-hover"
      }
      disabled={disabled}
      onClick={onClick}
    >
      <span>{label}</span>
      {ready ? (
        <Check
          aria-hidden="true"
          strokeWidth={2.5}
          className="h-4 w-4 text-emerald-600"
        />
      ) : null}
    </Button>
  );
});
