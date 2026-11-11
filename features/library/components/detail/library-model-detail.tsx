"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import { LibraryDetailActions } from "@/features/library/components/detail/library-detail-actions";
import {
  LibraryDetailFrame,
  LibraryDetailHeading,
} from "@/features/library/components/detail/library-detail-shell";
import { buildDownloadFilename } from "@/features/library/utils";
import { useDeleteModelGeneration } from "@/hooks/model-generations/use-delete-model-generation";
import { useOpenModelPortraitInStudio } from "@/hooks/studio/use-open-model-portrait-in-studio";
import { useAddUserModelFromGeneration } from "@/hooks/user-models/use-add-user-model-from-generation";
import { useUserModels } from "@/hooks/user-models/use-user-models";
import {
  USER_MODEL_NAME_MAX_LENGTH,
  addUserModelFromGenerationSchema,
  type AddUserModelFromGenerationInput,
} from "@/schemas/user-models/user-model.schema";
import type { ModelGenerationView } from "@/types/model-generation";

export function ModelDetailContent({
  generation,
  createdAt,
}: {
  generation: ModelGenerationView;
  createdAt: string;
}) {
  const router = useRouter();
  const deleteModelGeneration = useDeleteModelGeneration();
  const addUserModel = useAddUserModelFromGeneration();
  const { data: userModels } = useUserModels();
  const {
    openModelPortraitInStudio,
    isPreparing,
    error: openError,
  } = useOpenModelPortraitInStudio();
  const [savedModelId, setSavedModelId] = useState<string | null>(null);
  const form = useForm<AddUserModelFromGenerationInput>({
    resolver: zodResolver(addUserModelFromGenerationSchema),
    defaultValues: {
      modelGenerationId: generation.id,
      name: "",
    },
  });

  const outputUrl = generation.outputUrl;
  const existingSaved = userModels?.find(
    (model) => model.source_model_generation_id === generation.id,
  );
  const activeSavedId = savedModelId ?? existingSaved?.id ?? null;
  const watchedName = useWatch({ control: form.control, name: "name" });
  const activeSavedName = existingSaved?.name ?? watchedName;
  const canAdd =
    Boolean(outputUrl) && generation.status === "completed" && !activeSavedId;
  const nameError = form.formState.errors.name?.message;
  const isSaving = form.formState.isSubmitting || addUserModel.isPending;

  const onSubmit = form.handleSubmit((values) => {
    if (!canAdd) {
      return;
    }

    addUserModel.mutate(values, {
      onSuccess: (userModel) => {
        setSavedModelId(userModel.id);
        form.setValue("name", userModel.name);
      },
    });
  });

  return (
    <LibraryDetailFrame image={outputUrl} imageAlt="Studio model portrait">
      <LibraryDetailHeading
        eyebrow="Model Generation"
        title="Studio portrait"
        createdAt={createdAt}
      />
      <LibraryAssetRow
        src={generation.sourceImageUrl}
        label="Source"
        name="Uploaded photo"
      />
      {canAdd || activeSavedId ? (
        <div className="space-y-3 rounded-xl border border-border bg-surface p-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Save as model
            </p>
            <p className="mt-1 text-xs text-muted">
              Name this portrait to reuse it in Try-On and Reference.
            </p>
          </div>
          {activeSavedId ? (
            <p className="text-sm font-medium text-foreground">
              Saved as {activeSavedName}
            </p>
          ) : (
            <form className="space-y-3" onSubmit={onSubmit} noValidate>
              <label className="block">
                <span className="sr-only">Model name</span>
                <input
                  type="text"
                  maxLength={USER_MODEL_NAME_MAX_LENGTH}
                  placeholder="e.g. Trains"
                  disabled={isSaving}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none placeholder:text-muted focus:border-accent disabled:opacity-60"
                  {...form.register("name")}
                />
              </label>
              {nameError ? (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {nameError}
                </p>
              ) : null}
              <Button className="w-full" type="submit" disabled={isSaving}>
                <span className="inline-flex items-center gap-2">
                  {isSaving ? <PakpushSpinner /> : null}
                  {isSaving ? "Saving..." : "Add to models"}
                </span>
              </Button>
              {addUserModel.isError ? (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {addUserModel.error.message}
                </p>
              ) : null}
            </form>
          )}
        </div>
      ) : null}
      <LibraryDetailActions
        open={
          outputUrl
            ? {
                label: "Open in Studio",
                onOpen: () => {
                  void openModelPortraitInStudio({
                    imageUrl: outputUrl,
                    modelId: activeSavedId ?? undefined,
                    name: activeSavedName.trim() || "Studio portrait",
                  });
                },
                isPreparing,
                error: openError,
              }
            : undefined
        }
        downloadUrl={outputUrl}
        downloadFilename={
          outputUrl ? buildDownloadFilename("model-portrait", outputUrl) : ""
        }
        isDeleting={deleteModelGeneration.isPending}
        isDeleteError={deleteModelGeneration.isError}
        onCancelDelete={() => deleteModelGeneration.reset()}
        onConfirmDelete={() => {
          deleteModelGeneration.mutate(generation.id, {
            onSuccess: () => {
              router.push(APP_ROUTES.library);
            },
          });
        }}
      />
    </LibraryDetailFrame>
  );
}
