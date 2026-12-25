"use client";

import Link from "next/link";
import { useState } from "react";
import {
  agentUpdateRows,
  type AgentUpdateRow,
} from "@/features/apps/lib/agent-task-cards";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";

function AgentTaskLoader({ label }: { label: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className="flex items-center gap-1.5"
    >
      <span className="agent-reply-dot h-1.5 w-1.5 bg-muted" />
      <span className="agent-reply-dot h-1.5 w-1.5 bg-muted" />
      <span className="agent-reply-dot h-1.5 w-1.5 bg-muted" />
    </span>
  );
}

function AgentTaskCheck({ label }: { label: string }) {
  return (
    <svg
      aria-label={`${label} done`}
      className="size-4 shrink-0 text-accent"
      viewBox="0 0 64 64"
    >
      <circle
        className="buffer-connected-check-circle"
        cx="32"
        cy="32"
        r="26"
      />
      <path
        className="buffer-connected-check-mark"
        d="M20 33.5 28.5 42 45 24"
      />
    </svg>
  );
}

export function AgentTaskCard({
  row,
  onOpenPostSheet,
}: {
  row: AgentUpdateRow;
  onOpenPostSheet?: (toolId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const finished = row.status !== "running";

  return (
    <div>
      <button
        type="button"
        className="flex w-fit max-w-full items-center gap-1.5 py-1 text-left"
        onClick={() => {
          if (finished && row.summary) {
            setOpen((current) => !current);
          }
        }}
        aria-expanded={finished && row.summary ? open : undefined}
      >
        <span
          className={
            row.status === "running"
              ? "studio-generation-status-text text-base font-normal"
              : row.status === "error"
                ? "text-base font-normal text-red-600"
                : "text-base font-normal text-foreground"
          }
        >
          {row.label}
        </span>
        {row.status === "running" ? (
          <AgentTaskLoader label={row.label} />
        ) : row.status === "ok" ? (
          <AgentTaskCheck label={row.label} />
        ) : null}
      </button>
      {open && row.summary ? (
        <p className="pb-1 text-base font-normal text-foreground">{row.summary}</p>
      ) : null}
      {row.status === "ok" && row.href ? (
        <p className="pb-1 text-base font-normal text-foreground">
          You can look at it{" "}
          <Link
            href={row.href}
            className="text-link underline-offset-2 hover:text-link-hover hover:underline"
          >
            here
          </Link>
        </p>
      ) : null}
      {row.status === "ok" && row.captionToolId && onOpenPostSheet ? (
        <p className="pb-1 text-base font-normal text-foreground">
          <button
            type="button"
            className="text-link underline-offset-2 hover:text-link-hover hover:underline"
            onClick={() => onOpenPostSheet(row.captionToolId!)}
          >
            open push sheet to prepare content
          </button>
        </p>
      ) : null}
    </div>
  );
}

export function AgentTaskCardList({
  cards,
  contextCards,
  onOpenPostSheet,
}: {
  cards: AgentToolPart[];
  contextCards?: AgentToolPart[];
  onOpenPostSheet?: (toolId: string) => void;
}) {
  const rows = agentUpdateRows(cards, contextCards ?? cards);
  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="mb-3 flex flex-col gap-1">
      {rows.map((row) => (
        <AgentTaskCard
          key={row.id}
          row={row}
          onOpenPostSheet={onOpenPostSheet}
        />
      ))}
    </div>
  );
}
