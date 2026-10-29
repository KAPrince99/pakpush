import type { UseFormRegisterReturn } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";

export function BufferPostCaption({
  disabled,
  error,
  field,
}: {
  disabled: boolean;
  error?: string;
  field: UseFormRegisterReturn;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="buffer-caption">Caption</Label>
      <Textarea
        id="buffer-caption"
        rows={5}
        disabled={disabled}
        className="min-h-28"
        {...field}
      />
      <BufferFieldError message={error} />
    </div>
  );
}
