import {
  CREDITS_PER_IMAGE,
  type CreditTool,
} from "@/features/usage/constants";

export function formatPartialChargeNotice(input: {
  tool: CreditTool;
  successCount: number;
  totalCount: number;
  isPro?: boolean;
}): string | null {
  const successCount = Math.max(0, input.successCount);
  const totalCount = Math.max(successCount, input.totalCount);

  if (successCount <= 0 || successCount >= totalCount) {
    return null;
  }

  if (input.isPro) {
    return `${successCount} of ${totalCount} images saved. Failed images are not charged.`;
  }

  const credits = successCount * CREDITS_PER_IMAGE[input.tool];
  return `Charged ${credits} credits for ${successCount} of ${totalCount} images.`;
}

export function joinGenerationNotices(
  ...parts: Array<string | null | undefined>
) {
  const joined = parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" ");

  return joined || null;
}
