import { StudioImage } from "@/features/studio-shell/components/studio-image";

export function StudioSessionThumb({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative h-full w-full">
      <StudioImage
        src={src}
        alt={alt}
        sizes="64px"
        className="object-contain p-1"
      />
    </div>
  );
}
