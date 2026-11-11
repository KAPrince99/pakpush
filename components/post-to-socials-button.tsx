import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { BufferIcon } from "@/features/buffer/components/buffer-icon";
import {
  BUFFER_ACTION_LABEL,
  BUFFER_HOVER_LABEL,
} from "@/features/buffer/constants";
import type { BufferStudioStatus } from "@/features/buffer/lib/buffer-studio-status";
import { cn } from "@/lib/utils";

type PostToSocialsButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "variant"
> & {
  status: BufferStudioStatus;
  checking?: boolean;
  hasResult?: boolean;
};

export function PostToSocialsButton({
  status,
  checking = false,
  hasResult = false,
  disabled = false,
  className,
  type = "button",
  ...props
}: PostToSocialsButtonProps) {
  const label = BUFFER_ACTION_LABEL;
  const spacer =
    label.length >= BUFFER_HOVER_LABEL.length
      ? label
      : BUFFER_HOVER_LABEL;
  const hasBufferTokens =
    status === "ready" || status === "connected_no_channels";
  const muted = checking || (hasBufferTokens && !hasResult);

  return (
    <Button
      type={type}
      {...props}
      disabled={disabled || muted}
      aria-label={label}
      data-buffer-status={status}
      className={cn(
        muted
          ? "gap-2 bg-hover text-muted"
          : "group/share gap-2 bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100",
        className,
      )}
    >
      {checking ? (
        <PakpushSpinner
          tone={muted ? "onSurface" : "onPrimary"}
          className="h-4 w-4"
        />
      ) : (
        <BufferIcon className="h-4 w-4 shrink-0" />
      )}
      <span className="relative inline-grid justify-items-start overflow-hidden">
        <span className="invisible col-start-1 row-start-1 whitespace-nowrap">
          {spacer}
        </span>
        <span className="col-start-1 row-start-1 whitespace-nowrap transition duration-300 ease-out group-hover/share:-translate-y-1.5 group-hover/share:opacity-0">
          {label}
        </span>
        <span className="col-start-1 row-start-1 translate-y-1.5 whitespace-nowrap opacity-0 transition duration-300 ease-out group-hover/share:translate-y-0 group-hover/share:opacity-100">
          {BUFFER_HOVER_LABEL}
        </span>
      </span>
    </Button>
  );
}
