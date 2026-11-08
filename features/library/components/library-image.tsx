"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function LibraryImage({
  src,
  alt,
  className,
  eager = false,
  highPriority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  /** Start fetching immediately (first page / detail). */
  eager?: boolean;
  /** Mark as LCP-ish; keep this to a few images only. */
  highPriority?: boolean;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    const node = imageRef.current;
    // Cached images can finish before onLoad is attached.
    if (node?.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  return (
    // Keep invisible until fully decoded so progressive JPEG/WebP scan lines
    // (top→bottom paint) never show — the card bg stays until then.
    // eslint-disable-next-line @next/next/no-img-element -- library covers load direct from CDN
    <img
      ref={imageRef}
      src={src}
      alt={alt}
      loading={eager || highPriority ? "eager" : "lazy"}
      fetchPriority={highPriority ? "high" : "auto"}
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={cn(
        "absolute inset-0 h-full w-full transition-opacity duration-150",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
