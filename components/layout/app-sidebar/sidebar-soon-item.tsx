import type { LucideIcon } from "lucide-react";
import { memo } from "react";

export const SidebarSoonItem = memo(function SidebarSoonItem({
  label,
  icon: Icon,
}: {
  label: string;
  icon?: LucideIcon;
}) {
  return (
    <span className="flex items-center gap-3 px-3 py-2 text-base text-muted">
      {Icon ? (
        <Icon aria-hidden className="size-[18px] shrink-0" strokeWidth={1.75} />
      ) : null}
      <span className="truncate">{label}</span>
      <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wide">
        Soon
      </span>
    </span>
  );
});
