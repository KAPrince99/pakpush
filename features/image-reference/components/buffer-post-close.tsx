import { memo } from "react";
import { Button } from "@/components/ui/button";

export const BufferPostClose = memo(function BufferPostClose({
  onClose,
}: {
  onClose: () => void;
}) {
  return (
    <div className="flex justify-end">
      <Button type="button" variant="secondary" size="sm" onClick={onClose}>
        Close
      </Button>
    </div>
  );
});
