type StudioGenerationProgressProps = {
  message: string;
};

export function StudioGenerationProgress({
  message,
}: StudioGenerationProgressProps) {
  return (
    <>
      <div aria-hidden="true">
        <svg
          viewBox="0 0 160 160"
          className="h-40 w-40 text-foreground"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g
            className="studio-generation-sparkles"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          >
            <path
              className="studio-generation-sparkle studio-generation-sparkle-1"
              d="M38 36v16M30 44h16"
            />
            <path
              className="studio-generation-sparkle studio-generation-sparkle-2"
              d="M124 28v10M119 33h10"
            />
            <path
              className="studio-generation-sparkle studio-generation-sparkle-3"
              d="M128 78v12M122 84h12"
            />
            <path
              className="studio-generation-sparkle studio-generation-sparkle-4"
              d="M44 118v10M39 123h10"
            />
          </g>
          <g className="studio-generation-wand">
            <path
              d="M68 62 122 132"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M68 62 122 132"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M80 28 88.8 49.2 111 52.4 93.2 66.8 99.4 88.6 80 75.6 60.6 88.6 66.8 66.8 49 52.4 71.2 49.2Z"
              fill="#f5c518"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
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
