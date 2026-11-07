import { Input } from "@/components/ui/input";
import { ToolSearchShortcutHint } from "@/features/apps/components/tool-search-shortcut-hint";
import { cn } from "@/lib/utils";

export function ToolSearchInputFallback() {
  return (
    <div className="relative mx-auto min-w-0 max-w-2xl flex-1 lg:mx-0 lg:max-w-2xl">
      <Input
        type="search"
        placeholder="Search tools"
        aria-label="Search tools"
        className={cn(
          "h-11 bg-surface pr-12",
          "[&::-webkit-search-cancel-button]:appearance-none",
          "[&::-webkit-search-decoration]:appearance-none",
        )}
        disabled
      />
      <ToolSearchShortcutHint showEsc={false} />
    </div>
  );
}
