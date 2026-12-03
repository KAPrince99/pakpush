import Image from "next/image";
import { cn } from "@/lib/utils";

function isEphemeralSrc(src: string) {
  return src.startsWith("blob:") || src.startsWith("data:");
}

function isRemoteSrc(src: string) {
  return /^https?:\/\//i.test(src);
}

export type AppImageProps = {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  /** Skip the Next optimizer. Defaults to true for remote URLs. */
  unoptimized?: boolean;
  onError?: () => void;
  onLoad?: () => void;
};

/**
 * App-wide next/image wrapper. Ephemeral blob/data URLs fall back to <img>;
 * remote URLs default to unoptimized to avoid optimizer timeouts on many
 * Supabase/CDN assets. Local /public paths stay optimized.
 */
export function AppImage({
  src,
  alt,
  className,
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  unoptimized,
  onError,
  onLoad,
}: AppImageProps) {
  const ephemeral = isEphemeralSrc(src);
  const remote = isRemoteSrc(src);
  const skipOptimizer = unoptimized ?? remote;

  if (ephemeral) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- blob/data URLs are not valid next/image sources
      <img
        src={src}
        alt={alt}
        className={cn(fill && "absolute inset-0 h-full w-full", className)}
        onError={onError}
        onLoad={onLoad}
      />
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? "100vw"}
        priority={priority}
        unoptimized={skipOptimizer}
        className={className}
        onError={onError}
        onLoad={onLoad}
      />
    );
  }

  if (width != null && height != null) {
    return (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        unoptimized={skipOptimizer}
        className={className}
        onError={onError}
        onLoad={onLoad}
      />
    );
  }

  // Sized by CSS (h-full/w-full, size-*); still go through next/image.
  return (
    <Image
      src={src}
      alt={alt}
      width={width ?? 64}
      height={height ?? 64}
      sizes={sizes ?? "64px"}
      priority={priority}
      unoptimized={skipOptimizer}
      className={className}
      onError={onError}
      onLoad={onLoad}
    />
  );
}
