import { PakpushSpinner } from "@/components/brand/pakpush-spinner";

type BufferPostLastPublishProps = {
  pending: boolean;
  failed: boolean;
  lines: { id: string; text: string }[];
};

export function BufferPostLastPublish({
  pending,
  failed,
  lines,
}: BufferPostLastPublishProps) {
  return (
    <>
      {pending ? (
        <div
          role="status"
          aria-label="Loading the last post"
          className="flex items-center py-0.5"
        >
          <PakpushSpinner tone="onSurface" />
        </div>
      ) : null}
      {failed ? (
        <p className="text-sm text-red-600">The last post could not be loaded.</p>
      ) : null}
      {lines.length > 0 ? (
        <div className="space-y-1">
          <p className="text-sm font-medium">Last post</p>
          <ul className="space-y-1 text-sm text-muted">
            {lines.map((line) => (
              <li key={line.id}>{line.text}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
