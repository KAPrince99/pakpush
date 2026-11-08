import { AppImage } from "@/components/ui/app-image";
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
    <AppImage
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 640px) 50vw, 25vw"
      priority={eager}
      className={cn("object-cover", className)}
    />
  );
}
