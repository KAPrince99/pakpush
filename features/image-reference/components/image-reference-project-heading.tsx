"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Info, Pencil, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { APP_ROUTES } from "@/features/auth/constants";
import {
  IMAGE_REFERENCE_LAB_DESCRIPTION,
  IMAGE_REFERENCE_LAB_LABEL,
  IMAGE_REFERENCE_SESSION_TITLE,
} from "@/features/image-reference/constants";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useUpdateProjectName } from "@/hooks/projects/use-update-project-name";
import { cn } from "@/lib/utils";

export function ImageReferenceProjectHeading() {
  const projectName = useImageReferenceStore((state) => state.projectName);
  const projectId = useImageReferenceStore((state) => state.projectId);
  const setProjectName = useImageReferenceStore(
    (state) => state.setProjectName,
  );
  const renameProject = useUpdateProjectName();
  const { isGenerating } = useImageReferenceMockGenerate();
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

  function startEditing() {
    if (isGenerating) {
      return;
    }

    setDraft(projectName);
    setIsEditing(true);
  }

  function save() {
    const next = draft.trim().slice(0, 80) || IMAGE_REFERENCE_SESSION_TITLE;

    if (next === projectName) {
      setIsEditing(false);
      return;
    }

    if (!projectId) {
      setProjectName(next);
      setIsEditing(false);
      return;
    }

    renameProject.mutate(
      { projectId, name: next },
      {
        onSuccess: (project) => {
          setProjectName(project.name);
          setIsEditing(false);
        },
      },
    );
  }

  function cancel() {
    setDraft(projectName);
    setIsEditing(false);
  }

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-start gap-2">
        {isGenerating ? (
          <span
            aria-label="Back to All Tools"
            aria-disabled="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted opacity-50"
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
              {IMAGE_REFERENCE_LAB_LABEL}
            </p>
            <button
              type="button"
              aria-label={`About ${IMAGE_REFERENCE_LAB_LABEL}`}
              aria-expanded={showInfo}
              onClick={() => setShowInfo((open) => !open)}
              className="inline-flex shrink-0 cursor-pointer text-[#c2a24a]"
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
                    isGenerating
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer",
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
              {IMAGE_REFERENCE_LAB_DESCRIPTION}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
