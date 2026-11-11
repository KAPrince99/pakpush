"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";

type StudioPartialResultBannerProps = {
  message: string;
  onRetry: () => void;
};

export const StudioPartialResultBanner = memo(
  function StudioPartialResultBanner({
    message,
    onRetry,
  }: StudioPartialResultBannerProps) {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center p-4">
        <div className="pointer-events-auto flex max-w-lg flex-col items-center gap-3 rounded-lg border border-border bg-white/95 px-4 py-3 text-center shadow-sm backdrop-blur-sm">
          <p className="text-sm leading-5 text-foreground">{message}</p>
          <Button type="button" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      </div>
    );
  },
);
