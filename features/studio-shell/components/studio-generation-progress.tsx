import { PakpushSpinner } from "@/components/brand/pakpush-spinner";

type StudioGenerationProgressProps = {
  message: string;
};

export function StudioGenerationProgress({
  message,
}: StudioGenerationProgressProps) {
  return (
    <div className="flex flex-col items-center gap-8">
      <PakpushSpinner className="size-16" tone="onSurface" />
      <p
        key={message}
        aria-live="polite"
        className="studio-generation-status text-base font-medium"
      >
        <span className="studio-generation-status-text">{message}</span>
      </p>
    </div>
  );
}
