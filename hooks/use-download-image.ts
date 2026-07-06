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
    } catch {
      setError("Unable to download the image.");
    } finally {
      setIsDownloading(false);
    }
  }

  return { download, isDownloading, error };
}
