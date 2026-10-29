import { memo } from "react";

export const BufferPostPreview = memo(function BufferPostPreview({
  imageUrl,
}: {
  imageUrl: string;
}) {
  return (
    <div className="flex min-h-72 items-center justify-center border border-border bg-surface p-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt="Generated image to post"
        className="max-h-[28rem] w-full object-contain"
      />
    </div>
  );
});
