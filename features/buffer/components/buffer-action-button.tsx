"use client";

import { Button } from "@/components/ui/button";
import { BufferIcon } from "@/features/buffer/components/buffer-icon";
import { cn } from "@/lib/utils";

type BufferActionButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "children"
> & {
  children: React.ReactNode;
};

export function BufferActionButton({
  children,
  className,
  type = "button",
  ...props
}: BufferActionButtonProps) {
  return (
    <Button
      type={type}
      {...props}
      className={cn(
        "gap-2 bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100",
        className,
      )}
    >
      <BufferIcon className="h-4 w-4 shrink-0" />
      {children}
    </Button>
  );
}
