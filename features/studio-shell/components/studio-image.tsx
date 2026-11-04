import Image from "next/image";

type StudioImageProps = {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  sizes?: string;
};

export function StudioImage({
  src,
  alt,
  className,
  fill = false,
  sizes,
}: StudioImageProps) {
  const isLocal = src.startsWith("blob:") || src.startsWith("data:");

  if (!fill || isLocal) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} className={className} />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      className={className}
    />
  );
}
