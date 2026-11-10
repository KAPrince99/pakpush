import { memo } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const BufferPostCustomiseChannels = memo(
  function BufferPostCustomiseChannels({
    active,
    disabled,
    onToggle,
  }: {
    active: boolean;
    disabled?: boolean;
    onToggle: () => void;
  }) {
    return (
      <button
        id="buffer-post-editor-customise"
        type="button"
        disabled={disabled}
        aria-pressed={active}
        style={{ borderRadius: 9999 }}
        className={cn(
          "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 border border-orange-500 bg-orange-500 px-3 text-xs font-semibold text-white transition hover:border-orange-600 hover:bg-orange-600",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        )}
        onClick={onToggle}
      >
        {active ? "Use same post" : "Customise each channel"}
        <ChevronRight className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden />
      </button>
    );
  },
);

