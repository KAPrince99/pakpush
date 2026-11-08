"use client";

import { useCallback, useState } from "react";
import { Pencil } from "lucide-react";
import { StudioProjectNameEditor } from "@/features/studio-shell/components/studio-project-name-editor";
import { formatGenerationDate } from "@/features/library/utils";
import { useUpdateProjectName } from "@/hooks/projects/use-update-project-name";

export function LibraryDetailHeading({
  eyebrow,
  title,
  createdAt,
  projectId = null,
  onTitleChange,
}: {
  eyebrow: string;
  title: string;
  createdAt: string;
  projectId?: string | null;
  onTitleChange?: (name: string) => void;
}) {
  const createdAtLabel = formatGenerationDate(createdAt);
  const renameProject = useUpdateProjectName();
  const [wantEdit, setWantEdit] = useState(false);
  const [draft, setDraft] = useState(title);
  const canRename = Boolean(projectId && onTitleChange);

  const startEditing = useCallback(() => {
    if (!canRename) {
      return;
    }
    setDraft(title);
    setWantEdit(true);
  }, [canRename, title]);

  const save = useCallback(() => {
    if (!projectId || !onTitleChange) {
      setWantEdit(false);
      return;
    }

    const next = draft.trim().slice(0, 80) || title;
    if (next === title) {
      setWantEdit(false);
      return;
    }

    renameProject.mutate(
      { projectId, name: next },
      {
        onSuccess: (project) => {
          onTitleChange(project.name);
          setWantEdit(false);
        },
      },
    );
  }, [draft, onTitleChange, projectId, renameProject, title]);

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {eyebrow}
      </p>
      {wantEdit && canRename ? (
        <div className="mt-1 flex min-w-0 items-center gap-1">
          <StudioProjectNameEditor
            value={draft}
            pending={renameProject.isPending}
            onChange={setDraft}
            onSave={save}
            onCancel={() => setWantEdit(false)}
          />
        </div>
      ) : (
        <div className="mt-1 flex min-w-0 items-center gap-2">
          <h1 className="min-w-0 truncate text-xl font-semibold tracking-tight">
            {title}
          </h1>
          {canRename ? (
            <button
              type="button"
              aria-label="Rename project"
              onClick={startEditing}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-foreground"
            >
              <Pencil aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          ) : null}
        </div>
      )}
      {renameProject.isError ? (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
          Unable to rename this project. Please try again.
        </p>
      ) : null}
      {createdAtLabel ? (
        <p className="mt-1 text-sm text-muted">Generated {createdAtLabel}</p>
      ) : null}
    </div>
  );
}
