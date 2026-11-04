"use client";

import { memo, useCallback, useState } from "react";
import { Info, Pencil } from "lucide-react";
import { StudioProjectBackLink } from "@/features/studio-shell/components/studio-project-back-link";
import { StudioProjectNameEditor } from "@/features/studio-shell/components/studio-project-name-editor";
import { STUDIO_PROJECT_FALLBACK_NAME } from "@/features/studio-shell/constants";
import { useUpdateProjectName } from "@/hooks/projects/use-update-project-name";
import { cn } from "@/lib/utils";

type StudioProjectHeadingProps = {
  toolLabel: string;
  toolDescription: string;
  projectName: string;
  projectId: string | null;
  onProjectNameChange: (name: string) => void;
  isGenerating: boolean;
  fallbackName?: string;
};

export const StudioProjectHeading = memo(function StudioProjectHeading({
  toolLabel,
  toolDescription,
  projectName,
  projectId,
  onProjectNameChange,
  isGenerating,
  fallbackName = STUDIO_PROJECT_FALLBACK_NAME,
}: StudioProjectHeadingProps) {
  const renameProject = useUpdateProjectName();
  const [wantEdit, setWantEdit] = useState(false);
  const [draft, setDraft] = useState(projectName);
  const [showInfo, setShowInfo] = useState(false);
  const isEditing = wantEdit && !isGenerating;

  const startEditing = useCallback(() => {
    if (isGenerating) {
      return;
    }

    setDraft(projectName);
    setWantEdit(true);
  }, [isGenerating, projectName]);

  const save = useCallback(() => {
    const next = draft.trim().slice(0, 80) || fallbackName;

    if (next === projectName) {
      setWantEdit(false);
      return;
    }

    if (!projectId) {
      onProjectNameChange(next);
      setWantEdit(false);
      return;
    }

    renameProject.mutate(
      { projectId, name: next },
      {
        onSuccess: (project) => {
          onProjectNameChange(project.name);
          setWantEdit(false);
        },
      },
    );
  }, [draft, fallbackName, onProjectNameChange, projectId, projectName, renameProject]);

  const cancel = useCallback(() => {
    setWantEdit(false);
  }, []);

  const toggleInfo = useCallback(() => {
    setShowInfo((open) => !open);
  }, []);

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-start gap-2">
        <StudioProjectBackLink disabled={isGenerating} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-base font-semibold leading-tight text-muted">
              {toolLabel}
            </p>
            <button
              type="button"
              aria-label={`About ${toolLabel}`}
              aria-expanded={showInfo}
              disabled={isGenerating}
              onClick={toggleInfo}
              className={cn(
                "inline-flex shrink-0 text-warning",
                isGenerating ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <Info aria-hidden="true" className="h-4 w-4" strokeWidth={2.25} />
            </button>
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            {isEditing ? (
              <StudioProjectNameEditor
                value={draft}
                pending={renameProject.isPending}
                onChange={setDraft}
                onSave={save}
                onCancel={cancel}
              />
            ) : (
              <>
                <p className="truncate text-base font-semibold leading-tight text-foreground">
                  {projectName}
                </p>
                <button
                  type="button"
                  aria-label="Rename project"
                  disabled={isGenerating}
                  onClick={startEditing}
                  className={cn(
                    "inline-flex shrink-0 text-foreground transition-colors hover:text-muted",
                    isGenerating ? "cursor-not-allowed" : "cursor-pointer",
                  )}
                >
                  <Pencil
                    aria-hidden="true"
                    className="h-4 w-4"
                    strokeWidth={1.75}
                  />
                </button>
              </>
            )}
          </div>
          {isEditing && renameProject.error ? (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {renameProject.error.message}
            </p>
          ) : null}
          {showInfo ? (
            <p className="mt-2 max-w-xs text-xs leading-5 text-muted">
              {toolDescription}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
});
