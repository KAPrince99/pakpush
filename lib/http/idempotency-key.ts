import { AppError } from "@/lib/errors";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const IDEMPOTENCY_KEY_HEADER = "idempotency-key";

export function parseIdempotencyKeyHeader(
  value: string | null | undefined,
): string {
  const raw = value?.trim() ?? "";
  if (!raw) {
    throw AppError.validation("Idempotency-Key header is required.");
  }
  if (!UUID_RE.test(raw)) {
    throw AppError.validation("Idempotency-Key must be a UUID.");
  }
  return raw;
}
