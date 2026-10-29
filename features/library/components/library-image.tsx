import { cn } from "@/lib/utils";

export function LibraryImage({
  src,
  alt,
  className,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  return (
    // The library grid loads many remote files at once. The Next image
    // optimizer fetches each one on the server, and those requests time out.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      className={cn("absolute inset-0 h-full w-full", className)}
    />
  );
}
