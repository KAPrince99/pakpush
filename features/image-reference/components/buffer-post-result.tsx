function formatDueAt(dueAt: string | null) {
  if (!dueAt) {
    return null;
  }

  const date = new Date(dueAt);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function BufferPostResult({
  count,
  dueAt,
}: {
  count: number;
  dueAt: string | null;
}) {
  const dueLabel = formatDueAt(dueAt);

  return (
    <div className="mt-6 space-y-2">
      <p className="text-sm font-medium">Queued in Buffer</p>
      {count > 1 ? (
        <p className="text-sm text-muted">Sent to {count} channels.</p>
      ) : null}
      {dueLabel ? <p className="text-sm text-muted">Goes out {dueLabel}.</p> : null}
    </div>
  );
}
