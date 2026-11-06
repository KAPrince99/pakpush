"use client";

/** Layout shell — collaborator tagging is not wired to Buffer yet. */
export function BufferPostCollaborators({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <p className="w-28 shrink-0 text-sm font-medium text-foreground sm:w-32">
        Collaborators
      </p>
      <input
        type="text"
        value={value}
        disabled={disabled}
        placeholder="Add Collaborators"
        title="Collaborators are saved per channel; Buffer send comes later"
        className="flex h-8 min-w-0 flex-1 border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-70"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
