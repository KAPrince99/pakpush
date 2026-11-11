"use client";

import { useState } from "react";
import { AppImage } from "@/components/ui/app-image";
import { BufferServiceIcon } from "@/features/buffer/components/buffer-service-icon";
import { cn } from "@/lib/utils";

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function BufferChannelAvatar({
  name,
  service,
  avatarUrl,
  size = "sm",
  className,
}: {
  name: string;
  service: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(avatarUrl) && !imageFailed;
  const avatarSize =
    size === "lg" ? "size-20 sm:size-24" : size === "md" ? "size-10" : "size-7";
  const badgeSize =
    size === "lg" ? "size-6" : size === "md" ? "size-4" : "size-3.5";
  const iconSize =
    size === "lg" ? "size-5" : size === "md" ? "size-3.5" : "size-3";
  const textSize =
    size === "lg" ? "text-xl" : size === "md" ? "text-xs" : "text-[0.625rem]";
  const pixelSize = size === "lg" ? 96 : size === "md" ? 40 : 28;

  return (
    <span
      className={cn("relative inline-flex shrink-0", avatarSize, className)}
      aria-hidden
    >
      {showImage ? (
        <AppImage
          src={avatarUrl!}
          alt=""
          width={pixelSize}
          height={pixelSize}
          className={cn("rounded-full object-cover", avatarSize)}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span
          style={{ borderRadius: 9999 }}
          className={cn(
            "flex items-center justify-center bg-hover font-semibold text-foreground",
            avatarSize,
            textSize,
          )}
        >
          {initialsFromName(name)}
        </span>
      )}
      <span
        className={cn(
          "absolute -bottom-0.5 -right-0.5 flex items-center justify-center overflow-hidden border border-background bg-background",
          badgeSize,
        )}
      >
        <BufferServiceIcon service={service} className={iconSize} />
      </span>
    </span>
  );
}
