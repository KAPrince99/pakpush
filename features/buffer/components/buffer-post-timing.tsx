import type { UseFormRegisterReturn } from "react-hook-form";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { isBufferScheduleInPast } from "@/schemas/buffer/buffer.schema";
import { cn } from "@/lib/utils";

function formatScheduledAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const OPTIONS = [
  { value: "now", label: "Post now" },
  { value: "schedule", label: "Schedule post" },
] as const;

export function BufferPostTiming({
  disabled,
  mode,
  scheduledAt,
  modeField,
  onModeChange,
  onSchedule,
}: {
  disabled: boolean;
  mode: "now" | "schedule";
  scheduledAt: string;
  modeField: UseFormRegisterReturn;
  onModeChange?: (mode: "now" | "schedule") => void;
  onSchedule: () => void;
}) {
  const scheduledLabel =
    mode === "schedule" ? formatScheduledAt(scheduledAt) : null;
  const scheduleIsPast = isBufferScheduleInPast(mode, scheduledAt);

  return (
    <fieldset id="buffer-post-editor-timing" className="min-w-0 space-y-1.5">
      <legend className="sr-only">When to post</legend>
      <input
        type="hidden"
        name={modeField.name}
        ref={modeField.ref}
        onBlur={modeField.onBlur}
        value={mode}
        readOnly
      />
      {scheduledLabel ? (
        <p className="text-xs text-muted sm:text-sm">Posts on {scheduledLabel}.</p>
      ) : null}
      <BufferFieldError
        message={
          scheduleIsPast
            ? "This time is in the past. Choose a new time."
            : undefined
        }
      />
      <div
        role="tablist"
        aria-label="When to post"
        className="inline-flex rounded-none border border-border bg-hover p-0.5"
      >
        {OPTIONS.map((option) => {
          const selected = mode === option.value;

          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={disabled}
              className={cn(
                "h-8 rounded-none px-3 text-xs font-medium transition-colors sm:px-4 sm:text-sm",
                selected
                  ? "bg-accent text-white shadow-sm"
                  : "bg-transparent text-muted hover:text-foreground",
                disabled && "cursor-not-allowed opacity-60",
              )}
              onClick={() => {
                if (disabled) {
                  return;
                }

                onModeChange?.(option.value);
                void modeField.onChange({
                  target: {
                    name: modeField.name,
                    value: option.value,
                  },
                });

                if (option.value === "schedule") {
                  onSchedule();
                }
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
