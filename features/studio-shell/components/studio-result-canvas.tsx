import { memo, type ReactNode } from "react";
import { StudioGenerationProgress } from "@/features/studio-shell/components/studio-generation-progress";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { cn } from "@/lib/utils";

type StudioResultCanvasProps = {
  outputUrl: string | null;
  outputAlt: string;
  isGenerating: boolean;
  progressMessage: string;
  emptyLabel?: string;
  media?: ReactNode;
  className?: string;
};

export const StudioResultCanvas = memo(function StudioResultCanvas({
  outputUrl,
  outputAlt,
  isGenerating,
  progressMessage,
  emptyLabel = "No result yet",
  media,
  className,
}: StudioResultCanvasProps) {
  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 w-full flex-1 flex-col",
        className,
      )}
    >
      <div className="relative min-h-0 w-full flex-1">
        {outputUrl ? (
          (media ?? (
            <StudioImage
              src={outputUrl}
              alt={outputAlt}
              className="absolute inset-0 h-full w-full object-contain"
            />
          ))
        ) : (
          <div className="flex h-full w-full items-center justify-center px-6 text-center">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-4">
                <StudioGenerationProgress message={progressMessage} />
              </div>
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
