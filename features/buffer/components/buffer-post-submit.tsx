import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";

type BufferPostSubmitProps = {
  disabled: boolean;
  pending: boolean;
  label: string;
};

export function BufferPostSubmit({ disabled, pending, label }: BufferPostSubmitProps) {
  return (
    <Button
      type="submit"
      disabled={disabled}
      className="shrink-0 gap-2 bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
    >
      {pending ? (
        <span
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      ) : null}
      {label}
      {!pending ? <Send className="size-4 shrink-0" aria-hidden /> : null}
    </Button>
  );
}
