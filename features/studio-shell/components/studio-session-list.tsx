import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StudioSessionListProps = {
  id?: string;
  isGenerating: boolean;
  title?: string;
  children: ReactNode;
};

export function StudioSessionList({
  id,
  isGenerating,
  title = "Items selected and uploaded",
  children,
}: StudioSessionListProps) {
  return (
    <div
      id={id}
      aria-busy={isGenerating}
      inert={isGenerating}
      className={cn(
        "space-y-3 p-4 sm:p-5",
        isGenerating && "pointer-events-none",
      )}
    >
      <p className="text-sm font-medium text-foreground">{title}</p>
      {children}
    </div>
  );
}
