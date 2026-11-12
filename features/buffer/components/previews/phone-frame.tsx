import { memo } from "react";
import { cn } from "@/lib/utils";

export const PhoneFrame = memo(function PhoneFrame({
  children,
  className,
  screenClassName,
  dark = false,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  screenClassName?: string;
  dark?: boolean;
  label?: string;
}) {
  return (
    <div className={cn("mx-auto flex w-full max-w-[30rem] flex-col gap-2", className)}>
      {label ? (
        <p className="text-center text-xs font-medium uppercase tracking-wide text-muted">
          {label}
        </p>
      ) : null}
      <div
        className={cn(
          "overflow-hidden rounded-[1.75rem] border-[6px] shadow-sm",
          dark ? "border-zinc-800 bg-black" : "border-zinc-900 bg-white",
        )}
      >
        <div
          className={cn(
            "relative mx-auto mt-2 h-5 w-28 rounded-full",
            dark ? "bg-zinc-800" : "bg-zinc-200",
          )}
          aria-hidden
        />
        <div
          className={cn(
            dark ? "bg-black text-white" : "bg-white text-zinc-900",
            screenClassName,
          )}
        >
          {children}
        </div>
        <div
          className={cn(
            "mx-auto mb-2 mt-1 h-1 w-32 rounded-full",
            dark ? "bg-zinc-700" : "bg-zinc-300",
          )}
          aria-hidden
        />
      </div>
    </div>
  );
});
