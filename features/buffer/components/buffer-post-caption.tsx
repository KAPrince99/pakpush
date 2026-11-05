"use client";

import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { StudioPromptInput } from "@/features/studio-shell/components/studio-prompt-input";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import { cn } from "@/lib/utils";

export function BufferPostCaption({
  value,
  disabled,
  edited,
  error,
  onChange,
}: {
  value: string;
  disabled: boolean;
  edited: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  const length = value.length;
  const overLimit = length > BUFFER_CAPTION_MAX_LENGTH;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-foreground">Caption</p>
        {edited ? (
          <span className="text-xs font-medium text-muted">Edited</span>
        ) : null}
      </div>
      <StudioPromptInput
        id="buffer-caption"
        value={value}
        disabled={disabled}
        maxLength={BUFFER_CAPTION_MAX_LENGTH}
        placeholder="Write a caption…"
        label="Caption"
        onChange={onChange}
      />
      <div className="flex items-start justify-between gap-3">
        <BufferFieldError message={error} />
        <p
          className={cn(
            "ml-auto shrink-0 text-xs tabular-nums",
            overLimit ? "text-red-600" : "text-muted",
          )}
        >
          {length} / {BUFFER_CAPTION_MAX_LENGTH}
        </p>
      </div>
    </div>
  );
}
