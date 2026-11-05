import { cn } from "@/lib/utils";

export function ToolSearchShortcutHint({
  showEsc,
  className,
}: {
  showEsc: boolean;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "pointer-events-none absolute top-1/2 right-2.5 grid -translate-y-1/2 place-items-center rounded-md border border-border bg-background px-1.5 py-0.5 font-sans text-[10px] font-medium tracking-wide text-muted select-none",
        "transition-[border-color,background-color,box-shadow] duration-200 ease-out",
        className,
      )}
      aria-hidden
    >
      <span
        data-active={!showEsc || undefined}
        className={cn(
          "col-start-1 row-start-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          showEsc
            ? "translate-y-1 scale-95 opacity-0"
            : "translate-y-0 scale-100 opacity-100",
        )}
      >
        F
      </span>
      <span
        data-active={showEsc || undefined}
        className={cn(
          "col-start-1 row-start-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          showEsc
            ? "translate-y-0 scale-100 opacity-100"
            : "-translate-y-1 scale-95 opacity-0",
        )}
      >
        Esc
      </span>
    </kbd>
  );
}
