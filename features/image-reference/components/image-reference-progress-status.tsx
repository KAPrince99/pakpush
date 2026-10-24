type ImageReferenceProgressStatusProps = {
  message: string;
};

export function ImageReferenceProgressStatus({
  message,
}: ImageReferenceProgressStatusProps) {
  return (
    <p
      key={message}
      aria-live="polite"
      className="image-reference-status text-base font-medium"
    >
      <span className="image-reference-status-text">{message}</span>
    </p>
  );
}
