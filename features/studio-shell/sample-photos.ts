import type { UploadedModel } from "@/features/models/types";

export type StudioSamplePhoto = {
  id: string;
  label: string;
  src: string;
  alt: string;
};

function fileNameFromUrl(url: string, fallbackName: string) {
  const withoutQuery = url.split("?")[0] ?? url;
  const last = withoutQuery.split("/").pop();
  return last && last.length > 0 ? last : fallbackName;
}

export async function loadSamplePhotoAsUpload(
  sample: StudioSamplePhoto,
): Promise<UploadedModel> {
  const response = await fetch(sample.src);

  if (!response.ok) {
    throw new Error("Unable to load the sample photo.");
  }

  const blob = await response.blob();
  const mimeType = blob.type || "image/jpeg";
  const fileName = fileNameFromUrl(sample.src, `${sample.id}.jpg`);
  const file = new File([blob], fileName, { type: mimeType });

  return {
    file,
    previewUrl: sample.src,
    fileName,
    fileSize: file.size,
    mimeType,
  };
}
