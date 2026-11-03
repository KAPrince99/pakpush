import type { UseFormRegisterReturn } from "react-hook-form";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";
import { isBufferScheduleInPast } from "@/schemas/buffer/buffer.schema";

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

export function BufferPostTiming({
  disabled,
  mode,
  scheduledAt,
  modeField,
  onSchedule,
}: {
  disabled: boolean;
  mode: "queue" | "schedule";
  scheduledAt: string;
  modeField: UseFormRegisterReturn;
  onSchedule: () => void;
}) {
  const scheduledLabel =
    mode === "schedule" ? formatScheduledAt(scheduledAt) : null;
  const scheduleIsPast = isBufferScheduleInPast(mode, scheduledAt);

  return (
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
            onClick={() => {
              if (!disabled) {
                onSchedule();
              }
            }}
            onChange={(event) => {
              modeField.onChange(event);
              onSchedule();
            }}
          />
          Schedule
        </label>
      </div>
      {scheduledLabel ? (
        <p className="text-sm text-muted">Posts on {scheduledLabel}.</p>
      ) : null}
      <BufferFieldError
        message={
          scheduleIsPast
            ? "This time is in the past. Choose a new time."
            : undefined
        }
      />
    </fieldset>
  );
}
