"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";

function toDateTimeLocal(value: string) {
  return value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/)?.[1] ?? "";
}

export function BufferPostSchedule({
  scheduledAt,
  onCancel,
  onDone,
}: {
  scheduledAt: string;
  onCancel: () => void;
  onDone: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(() => toDateTimeLocal(scheduledAt));
  const [error, setError] = useState<string>();

  useLayoutEffect(() => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    input.focus();

    if (typeof input.showPicker !== "function") {
      return;
    }

    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  }, []);

  function commit() {
    if (!value || Number.isNaN(Date.parse(value))) {
      setError("Choose a date and time.");
      return;
    }

    if (Date.parse(value) <= Date.now()) {
      setError("Choose a future time.");
      return;
    }

    onDone(value);
  }

  return (
    <div className="flex h-full min-h-72 flex-col gap-5">
      <div className="space-y-1.5">
        <Label htmlFor="buffer-when">Date and time</Label>
        <input
          ref={inputRef}
          id="buffer-when"
          type="datetime-local"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(undefined);
          }}
          className="h-10 w-full border border-border bg-surface px-3 text-sm"
        />
        <BufferFieldError message={error} />
      </div>
      <div className="mt-auto flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" onClick={commit}>
          Done
        </Button>
      </div>
    </div>
  );
}
