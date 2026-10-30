"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDownloadImage } from "@/hooks/use-download-image";
import { cn } from "@/lib/utils";

type DownloadButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "variant" | "onClick"
> & {
  url: string | null;
  filename: string;
};

export function DownloadButton({
  url,
  filename,
  disabled = false,
  className,
  type = "button",
  ...props
}: DownloadButtonProps) {
  const { download, isDownloading } = useDownloadImage();
  const canDownload = Boolean(url) && !disabled && !isDownloading;

  return (
    <Button
      type={type}
      {...props}
      variant="ghost"
      aria-label="Download generated image"
      disabled={!canDownload}
      className={cn(
        "h-10 w-10 px-0",
        url ? "text-foreground" : "text-muted",
        className,
      )}
      onClick={() => {
        if (!url) {
          return;
        }

        void download(url, filename);
      }}
    >
      <Download
        aria-hidden="true"
        className="h-5 w-5"
        strokeWidth={1.75}
      />
    </Button>
  );
}
