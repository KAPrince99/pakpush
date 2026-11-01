import type { UploadedModel } from "@/features/models/types";
import { getProjectNameQuery } from "@/server/queries/projects/get-project-name";

function fileNameFromUrl(url: string, fallbackName: string) {
  const withoutQuery = url.split("?")[0] ?? url;
  const last = withoutQuery.split("/").pop();

  return last && last.length > 0 ? last : fallbackName;
}

export async function savedStudioPhoto(
  url: string,
  fallbackName: string,
): Promise<UploadedModel> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Unable to load the saved images.");
  }

  const blob = await response.blob();
  const mimeType = blob.type || "image/jpeg";
  const fileName = fileNameFromUrl(url, fallbackName);
  const file = new File([blob], fileName, { type: mimeType });

  return {
    file,
    previewUrl: url,
    fileName,
    fileSize: file.size,
    mimeType,
  };
}

export async function savedProjectName(projectId: string | null, fallback: string) {
  if (!projectId) {
    return fallback;
  }

  const name = await getProjectNameQuery(projectId);

  return name?.trim() || fallback;
}
