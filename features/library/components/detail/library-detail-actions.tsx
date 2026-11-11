"use client";

import { useMemo, useState, type ReactNode } from "react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { PostToSocialsButton } from "@/components/post-to-socials-button";
import { BufferToolbarNotices } from "@/features/buffer/components/buffer-toolbar-notices";
import { LibraryDeleteDialog } from "@/features/library/components/library-delete-dialog";
import { useBufferHandoff } from "@/hooks/buffer/use-buffer-handoff";
import { useDownloadImage } from "@/hooks/use-download-image";

const DELETE_ERROR = "Unable to delete this generation. Please try again.";

type LibraryDetailOpenAction = {
  label: string;
  onOpen: () => void;
  isPreparing: boolean;
  error: string | null;
};

type LibraryDetailActionsProps = {
  open?: LibraryDetailOpenAction;
  openSlot?: ReactNode;
  downloadUrl: string | null;
  downloadFilename: string;
  /** Prefer multi-image post payloads when available (e.g. On-Model front+back). */
  postImageUrls?: string[];
  isDeleting: boolean;
  isDeleteError: boolean;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

export function LibraryDetailActions({
  open,
  openSlot,
  downloadUrl,
  downloadFilename,
  postImageUrls,
  isDeleting,
  isDeleteError,
  onCancelDelete,
  onConfirmDelete,
}: LibraryDetailActionsProps) {
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const sheetImageUrls = useMemo(() => {
    if (postImageUrls && postImageUrls.length > 0) {
      return postImageUrls;
    }
    return downloadUrl ? [downloadUrl] : null;
  }, [downloadUrl, postImageUrls]);
  const hasResult = Boolean(sheetImageUrls?.length);
  const handoff = useBufferHandoff({
    hasResult,
    resultUrl: sheetImageUrls?.[0] ?? null,
    isGenerating: false,
  });

  return (
    <div className="mt-auto space-y-2">
      {openSlot}
      {open ? (
        <>
          <Button
            className="w-full"
            onClick={open.onOpen}
            disabled={open.isPreparing}
          >
            <span className="inline-flex items-center gap-2">
              {open.isPreparing ? <PakpushSpinner /> : null}
              {open.isPreparing ? "Opening..." : open.label}
            </span>
          </Button>
          {open.error ? (
            <p className="text-center text-xs text-red-600 dark:text-red-400">
              {open.error}
            </p>
          ) : null}
        </>
      ) : null}
      {sheetImageUrls ? (
        <PostToSocialsButton
          className="w-full"
          status={handoff.status}
          checking={handoff.checking}
          hasResult={hasResult}
          onClick={handoff.onBufferClick}
        />
      ) : null}
      {downloadUrl ? (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => download(downloadUrl, downloadFilename)}
          disabled={isDownloading}
        >
          <span className="inline-flex items-center gap-2">
            {isDownloading ? <PakpushSpinner tone="onSurface" /> : null}
            {isDownloading ? "Downloading..." : "Download image"}
          </span>
        </Button>
      ) : null}
      {downloadError ? (
        <p className="text-center text-xs text-red-600 dark:text-red-400">
          {downloadError}
        </p>
      ) : null}
      <Button
        variant="ghost"
        className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
        onClick={() => setIsConfirmingDelete(true)}
      >
        Delete generation
      </Button>
      <BufferToolbarNotices handoff={handoff} postImageUrls={sheetImageUrls} />
      {isConfirmingDelete ? (
        <LibraryDeleteDialog
          count={1}
          isDeleting={isDeleting}
          error={isDeleteError ? DELETE_ERROR : null}
          onCancel={() => {
            if (!isDeleting) {
              onCancelDelete();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={onConfirmDelete}
        />
      ) : null}
    </div>
  );
}
