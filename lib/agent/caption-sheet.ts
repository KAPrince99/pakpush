import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";

const ON_MODEL_JOB_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type AgentCaptionSheet = {
  jobId: string;
  caption: string;
  imageUrl: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function agentCaptionSheetFromToolOutput(
  output: unknown,
): AgentCaptionSheet | null {
  const record = asRecord(output);
  const jobId = typeof record?.jobId === "string" ? record.jobId.trim() : "";
  const caption =
    typeof record?.caption === "string" ? record.caption.trim() : "";
  const imageUrl =
    typeof record?.imageUrl === "string" ? record.imageUrl.trim() : "";

  if (
    !ON_MODEL_JOB_ID.test(jobId) ||
    !caption ||
    !imageUrl ||
    !isPublicImageUrl(imageUrl)
  ) {
    return null;
  }

  return { jobId, caption, imageUrl };
}
