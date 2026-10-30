import { memo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type StudioSelectionCardProps = {
  label: string;
  name: string;
  detail: string;
  image: ReactNode;
  action: "edit" | "clear";
  onEdit: () => void;
  onClear: () => void;
};

export const StudioSelectionCard = memo(function StudioSelectionCard({
  label,
  name,
  detail,
  image,
  action,
  onEdit,
  onClear,
}: StudioSelectionCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-surface px-4 py-2 shadow-sm">
      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-hover">
        {image}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        <p className="text-xs text-muted">{detail}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`${action === "edit" ? "Edit" : "Clear"} ${label}`}
        onClick={action === "edit" ? onEdit : onClear}
        className="shrink-0"
      >
        {action === "edit" ? "Edit" : "Clear"}
      </Button>
    </div>
  );
});
