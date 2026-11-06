import { memo } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export const BufferPostClose = memo(function BufferPostClose({
  onClose,
}: {
  onClose: () => void;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="size-8 shrink-0 px-0 border-border bg-hover text-foreground hover:bg-hover"
      aria-label="Close"
      onClick={onClose}
    >
      <X className="size-4" strokeWidth={2.5} aria-hidden />
    </Button>
  );
});
