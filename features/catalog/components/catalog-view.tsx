"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useId, useRef, useState } from "react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { arrivalClass } from "@/features/apps/arrival";
import {
  CATALOG_ITEM_TYPE_LABELS,
  CATALOG_ITEM_TYPES,
  CATALOG_NAME_MAX_LENGTH,
  type CatalogItemType,
} from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { parseStudioUpload } from "@/features/studio-shell/parse-upload";
import { useCatalogItems } from "@/hooks/catalog/use-catalog-items";
import { useCreateCatalogItem } from "@/hooks/catalog/use-create-catalog-item";
import { useDeleteCatalogItem } from "@/hooks/catalog/use-delete-catalog-item";
import { useUpdateCatalogItem } from "@/hooks/catalog/use-update-catalog-item";
import { cn } from "@/lib/utils";

type EditorMode =
  | { kind: "closed" }
  | { kind: "create" }
  | { kind: "edit"; item: CatalogItem };

export function CatalogView() {
  const itemsQuery = useCatalogItems();
  const createMutation = useCreateCatalogItem();
  const updateMutation = useUpdateCatalogItem();
  const deleteMutation = useDeleteCatalogItem();

  const [editor, setEditor] = useState<EditorMode>({ kind: "closed" });
  const [pendingDelete, setPendingDelete] = useState<CatalogItem | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }
      if (pendingDelete) {
        setPendingDelete(null);
        return;
      }
      if (editor.kind !== "closed") {
        setEditor({ kind: "closed" });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor.kind, pendingDelete]);

  const items = itemsQuery.data ?? [];
  const busy =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  async function handleDelete() {
    if (!pendingDelete) {
      return;
    }

    setListError(null);

    try {
      await deleteMutation.mutateAsync({ id: pendingDelete.id });
      posthog.capture("catalog_item_deleted", {
        catalog_item_type: pendingDelete.type,
      });
      setPendingDelete(null);
      if (editor.kind === "edit" && editor.item.id === pendingDelete.id) {
        setEditor({ kind: "closed" });
      }
    } catch (error) {
      setListError(
        error instanceof Error ? error.message : "Unable to delete item.",
      );
    }
  }

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <div
          className={`flex flex-wrap items-start justify-between gap-3 ${arrivalClass(1)}`}
        >
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Catalog
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              What you sell — reuse these photos when generating in Studio.
            </p>
          </div>
          {editor.kind === "closed" && items.length > 0 ? (
            <Button
              type="button"
              size="sm"
              disabled={busy || itemsQuery.isError}
              onClick={() => setEditor({ kind: "create" })}
            >
              <Plus className="size-4" aria-hidden />
              Add item
            </Button>
          ) : null}
        </div>

        <div className={`mt-8 ${arrivalClass(2)}`}>
          {editor.kind !== "closed" ? (
            <CatalogItemEditor
              mode={editor}
              busy={busy}
              onCancel={() => setEditor({ kind: "closed" })}
              onCreate={async (input) => {
                await createMutation.mutateAsync(input);
                posthog.capture("catalog_item_created", {
                  catalog_item_type: input.type,
                });
                setEditor({ kind: "closed" });
              }}
              onUpdate={async (input) => {
                await updateMutation.mutateAsync(input);
                posthog.capture("catalog_item_updated", {
                  catalog_item_type: input.type,
                  image_changed: Boolean(input.file),
                });
                setEditor({ kind: "closed" });
              }}
            />
          ) : itemsQuery.isError ? (
            <p className="text-sm text-red-600">
              Couldn&apos;t load your catalog.{" "}
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => {
                  void itemsQuery.refetch();
                }}
              >
                Retry
              </button>
            </p>
          ) : itemsQuery.isPending ? (
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
              aria-busy="true"
              aria-label="Loading catalog"
            >
              {Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className="aspect-[3/4] animate-pulse rounded-lg bg-hover"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-border bg-hover px-6 py-16 text-center">
              <h2 className="text-base font-semibold text-foreground">
                No items yet
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                Add photos of the clothes, bags, or products you sell so Studio
                can reuse them.
              </p>
              <Button
                type="button"
                className="mt-6"
                onClick={() => setEditor({ kind: "create" })}
              >
                <Plus className="size-4" aria-hidden />
                Add item
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => (
                <li key={item.id}>
                  <article className="overflow-hidden rounded-lg border border-border bg-surface">
                    <div className="relative aspect-[3/4] bg-white">
                      <AppImage
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="220px"
                        className="object-contain p-2"
                      />
                    </div>
                    <div className="space-y-2 border-t border-border p-3">
                      <div>
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted">
                          {CATALOG_ITEM_TYPE_LABELS[item.type]}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          disabled={busy}
                          onClick={() => setEditor({ kind: "edit", item })}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          aria-label={`Delete ${item.name}`}
                          onClick={() => setPendingDelete(item)}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </Button>
                      </div>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}

          {listError ? (
            <p className="mt-4 text-sm text-red-600">{listError}</p>
          ) : null}
        </div>
      </div>

      {pendingDelete ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete catalog item?"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-foreground">
              Delete {pendingDelete.name}?
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              This removes it from your catalog. Studio sessions that already
              used the photo keep working.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={deleteMutation.isPending}
                onClick={() => setPendingDelete(null)}
              >
                Keep
              </Button>
              <Button
                type="button"
                disabled={deleteMutation.isPending}
                className="bg-red-600 text-white hover:bg-red-500"
                onClick={() => {
                  void handleDelete();
                }}
              >
                <span className="inline-flex items-center gap-2" aria-live="polite">
                  {deleteMutation.isPending ? <PakpushSpinner /> : null}
                  {deleteMutation.isPending ? "Deleting…" : "Delete"}
                </span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CatalogItemEditor({
  mode,
  busy,
  onCancel,
  onCreate,
  onUpdate,
}: {
  mode: Exclude<EditorMode, { kind: "closed" }>;
  busy: boolean;
  onCancel: () => void;
  onCreate: (input: {
    name: string;
    type: CatalogItemType;
    file: File;
  }) => Promise<void>;
  onUpdate: (input: {
    id: string;
    name: string;
    type: CatalogItemType;
    file?: File;
  }) => Promise<void>;
}) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEdit = mode.kind === "edit";

  const [name, setName] = useState(isEdit ? mode.item.name : "");
  const [type, setType] = useState<CatalogItemType>(
    isEdit ? mode.item.type : "product",
  );
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    isEdit ? mode.item.imageUrl : null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(nextFile: File | undefined) {
    if (!nextFile) {
      return;
    }

    const parsed = parseStudioUpload(nextFile);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setError(null);
    setFile(parsed.value.file);
    setPreviewUrl(parsed.value.previewUrl);
  }

  async function handleSubmit() {
    setError(null);
    const trimmed = name.trim();

    if (!trimmed) {
      setError("Enter a name.");
      return;
    }

    try {
      if (mode.kind === "create") {
        if (!file) {
          setError("Upload a photo.");
          return;
        }
        await onCreate({ name: trimmed, type, file });
        return;
      }

      await onUpdate({
        id: mode.item.id,
        name: trimmed,
        type,
        file: file ?? undefined,
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to save catalog item.",
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <div>
        <h2 className="text-sm font-medium text-foreground">
          {isEdit ? "Edit item" : "Add item"}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Photo, name, and type so Studio can filter the right assets.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">Photo</p>
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "relative flex aspect-[3/4] w-full max-w-xs items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-hover text-sm text-muted",
            !busy && "cursor-pointer hover:bg-surface",
          )}
        >
          {previewUrl ? (
            <AppImage
              src={previewUrl}
              alt=""
              fill
              sizes="320px"
              className="object-contain p-3"
            />
          ) : (
            "Choose photo"
          )}
        </button>
        <input
          id={fileInputId}
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif,.jfif"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            handleFileChange(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="catalog-item-name"
          className="text-sm font-medium text-foreground"
        >
          Name
        </label>
        <Input
          id="catalog-item-name"
          value={name}
          maxLength={CATALOG_NAME_MAX_LENGTH}
          disabled={busy}
          placeholder="e.g. Canvas tote"
          onChange={(event) => setName(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">Type</p>
        <div
          role="radiogroup"
          aria-label="Item type"
          className="flex flex-wrap gap-2"
        >
          {CATALOG_ITEM_TYPES.map((value) => {
            const selected = type === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={busy}
                onClick={() => setType(value)}
                className={cn(
                  "border px-3 py-2 text-sm font-medium transition-colors",
                  selected
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-foreground hover:bg-hover",
                  busy ? "cursor-not-allowed" : "cursor-pointer",
                )}
              >
                {CATALOG_ITEM_TYPE_LABELS[value]}
              </button>
            );
          })}
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleSubmit();
          }}
        >
          <span className="inline-flex items-center gap-2" aria-live="polite">
            {busy ? <PakpushSpinner /> : null}
            {busy ? "Saving…" : "Save"}
          </span>
        </Button>
      </div>
    </div>
  );
}
