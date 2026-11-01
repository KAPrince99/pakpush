"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Info, Pencil, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { APP_ROUTES } from "@/features/auth/constants";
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
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(projectName);
  const [showInfo, setShowInfo] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      return;
    }

    setDraft(projectName);
  }, [isEditing, projectName]);

  useEffect(() => {
    if (!isEditing) {
      return;
    }

    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isEditing]);

  useEffect(() => {
    if (!isGenerating || !isEditing) {
      return;
    }

    setDraft(projectName);
    setIsEditing(false);
  }, [isGenerating, isEditing, projectName]);

  const startEditing = useCallback(() => {
    if (isGenerating) {
      return;
    }

    setDraft(projectName);
    setIsEditing(true);
  }, [isGenerating, projectName]);

  const save = useCallback(() => {
    const next = draft.trim().slice(0, 80) || fallbackName;

    if (next === projectName) {
      setIsEditing(false);
      return;
    }

    if (!projectId) {
      onProjectNameChange(next);
      setIsEditing(false);
      return;
    }

    renameProject.mutate(
      { projectId, name: next },
      {
        onSuccess: (project) => {
          onProjectNameChange(project.name);
          setIsEditing(false);
        },
      },
    );
  }, [draft, fallbackName, onProjectNameChange, projectId, projectName, renameProject]);

  const cancel = useCallback(() => {
    setDraft(projectName);
    setIsEditing(false);
  }, [projectName]);

  const toggleInfo = useCallback(() => {
    setShowInfo((open) => !open);
  }, []);

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-start gap-2">
        {isGenerating ? (
          <span
            aria-label="Back to All Tools"
            aria-disabled="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-5 w-5"
              strokeWidth={1.75}
            />
          </span>
        ) : (
          <Link
            href={APP_ROUTES.apps}
            aria-label="Back to All Tools"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-hover"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-5 w-5"
              strokeWidth={1.75}
            />
          </Link>
        )}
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
                "inline-flex shrink-0 text-[#c2a24a]",
                isGenerating ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <Info aria-hidden="true" className="h-4 w-4" strokeWidth={2.25} />
            </button>
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            {isEditing ? (
              <>
                <Input
                  ref={inputRef}
                  value={draft}
                  aria-label="Project name"
                  maxLength={80}
                  disabled={renameProject.isPending}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      save();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      cancel();
                    }
                  }}
                  className="h-8 min-w-0 flex-1 px-2 text-base font-semibold leading-tight"
                />
                <button
                  type="button"
                  aria-label="Cancel rename"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={cancel}
                  disabled={renameProject.isPending}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  aria-label="Save project name"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={save}
                  disabled={renameProject.isPending}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-600 transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check
                    aria-hidden="true"
                    className="h-4 w-4"
                    strokeWidth={2.5}
                  />
                </button>
              </>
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
