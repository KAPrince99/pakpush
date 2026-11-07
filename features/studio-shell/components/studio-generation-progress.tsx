import Image from "next/image";

type StudioGenerationProgressProps = {
  message: string;
};

export function StudioGenerationProgress({
  message,
}: StudioGenerationProgressProps) {
  return (
    <div className="flex flex-col items-center gap-8">
      <Image
        src="/pakpush-mark-v3.png"
        alt=""
        width={128}
        height={120}
        aria-hidden="true"
        className="size-32 animate-spin"
        priority
      />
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
