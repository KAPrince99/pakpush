import type { UseFormRegisterReturn } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";

export function BufferPostTiming({
  disabled,
  mode,
  scheduleError,
  modeField,
  timeField,
}: {
  disabled: boolean;
  mode: "queue" | "schedule";
  scheduleError?: string;
  modeField: UseFormRegisterReturn;
  timeField: UseFormRegisterReturn;
}) {
  return (
    <>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">When to Post</legend>
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" value="queue" disabled={disabled} {...modeField} />
            Queue
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              value="schedule"
              disabled={disabled}
              {...modeField}
            />
            Schedule
          </label>
        </div>
      </fieldset>

      {mode === "schedule" ? (
        <div className="space-y-1.5">
          <Label htmlFor="buffer-time">Time</Label>
          <input
            id="buffer-time"
            type="datetime-local"
            disabled={disabled}
            className="h-10 w-full border border-border bg-surface px-3 text-sm"
            {...timeField}
          />
          <BufferFieldError message={scheduleError} />
        </div>
      ) : null}
    </>
  );
}
