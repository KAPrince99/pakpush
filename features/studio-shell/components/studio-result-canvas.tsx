import { memo, type ReactNode } from "react";

type StudioResultCanvasProps = {
  outputUrl: string | null;
  outputAlt: string;
  isGenerating: boolean;
  progress: ReactNode;
  emptyLabel?: string;
  media?: ReactNode;
};

export const StudioResultCanvas = memo(function StudioResultCanvas({
  outputUrl,
  outputAlt,
  isGenerating,
  progress,
  emptyLabel = "No result yet",
  media,
}: StudioResultCanvasProps) {
  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col">
      <div className="relative min-h-0 w-full flex-1">
        {outputUrl ? (
          media ?? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={outputUrl}
              alt={outputAlt}
              className="absolute inset-0 h-full w-full object-contain"
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 text-center">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-4">{progress}</div>
            ) : (
              <div>
                <p className="text-base font-medium text-foreground">
                  {emptyLabel}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
