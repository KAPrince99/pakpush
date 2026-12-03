"use client";

import { useState } from "react";

async function triggerDownload(url: string, filename: string): Promise<void> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Unable to download the image.");
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(objectUrl);
}

export function useDownloadImage() {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download(url: string, filename: string) {
    setError(null);
    setIsDownloading(true);

    try {
      await triggerDownload(url, filename);
      return true;
    } catch {
      setError("Unable to download the image.");
      return false;
    } finally {
      setIsDownloading(false);
    }
  }

  async function downloadMany(
    files: readonly { url: string; filename: string }[],
  ) {
    setError(null);
    setIsDownloading(true);

    let failed = 0;
    try {
      for (const file of files) {
        try {
          await triggerDownload(file.url, file.filename);
        } catch {
          failed += 1;
        }
      }

      if (failed > 0) {
        setError(
          failed === files.length
            ? "Unable to download the selected images."
            : `Downloaded some images, but ${failed} could not be saved.`,
        );
      }
    } finally {
      setIsDownloading(false);
    }
  }

  return { download, downloadMany, isDownloading, error };
}
