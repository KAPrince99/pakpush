import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BufferPendingSpinner } from "@/features/buffer/components/buffer-pending-spinner";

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
      aria-busy={pending}
      className="shrink-0 gap-2 rounded-none bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
    >
      {pending ? <BufferPendingSpinner /> : null}
      {label}
      {!pending ? <Send className="size-4 shrink-0" aria-hidden /> : null}
    </Button>
  );
}
