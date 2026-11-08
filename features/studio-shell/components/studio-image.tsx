import { AppImage } from "@/components/ui/app-image";

type StudioImageProps = {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
};

export function StudioImage({
  src,
  alt,
  className,
  fill = true,
  sizes = "100vw",
  priority,
}: StudioImageProps) {
  return (
    <AppImage
      src={src}
      alt={alt}
      fill={fill}
      sizes={sizes}
      priority={priority}
      className={className}
    />
  );
}
