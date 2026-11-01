type StudioGenerationProgressProps = {
  message: string;
};

export function StudioGenerationProgress({
  message,
}: StudioGenerationProgressProps) {
  return (
    <>
      <span
        aria-hidden="true"
        className="size-12 animate-spin rounded-full border-2 border-border border-t-foreground"
      />
      <p
        key={message}
        aria-live="polite"
        className="studio-generation-status text-base font-medium"
      >
        <span className="studio-generation-status-text">{message}</span>
      </p>
    </>
  );
}
