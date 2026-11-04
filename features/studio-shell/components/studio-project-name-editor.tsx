"use client";

import { useEffect, useRef } from "react";
import { Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";

type StudioProjectNameEditorProps = {
  value: string;
  pending: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
};

export function StudioProjectNameEditor({
  value,
  pending,
  onChange,
  onSave,
  onCancel,
}: StudioProjectNameEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <>
      <Input
        ref={inputRef}
        value={value}
        aria-label="Project name"
        maxLength={80}
        disabled={pending}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onSave();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        className="h-8 min-w-0 flex-1 px-2 text-base font-semibold leading-tight"
      />
      <button
        type="button"
        aria-label="Cancel rename"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onCancel}
        disabled={pending}
        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        <X aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
      </button>
      <button
        type="button"
        aria-label="Save project name"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onSave}
        disabled={pending}
        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-600 transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </>
  );
}
