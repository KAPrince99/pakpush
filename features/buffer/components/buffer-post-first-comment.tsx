"use client";

/** Layout shell — first-comment publishing is not wired to Buffer yet. */
export function BufferPostFirstComment(_props: {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <p className="w-28 shrink-0 text-sm font-medium text-foreground sm:w-32">
        First Comment
      </p>
      <input
        type="text"
        value=""
        disabled
        readOnly
        placeholder="Coming soon"
        title="First comment is coming soon"
        aria-label="First comment coming soon"
        className="flex h-8 min-w-0 flex-1 cursor-not-allowed border border-border bg-background px-3 text-sm text-muted placeholder:text-muted opacity-70"
      />
    </div>
  );
}
