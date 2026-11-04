import { StudioImage } from "@/features/studio-shell/components/studio-image";

export function StudioSessionThumb({ src, alt }: { src: string; alt: string }) {
  return (
    <StudioImage
      src={src}
      alt={alt}
      className="h-full w-full object-contain p-1"
    />
  );
}
