export const ON_MODEL_PROVIDER_ATTEMPTS = 3;

export const ON_MODEL_PROVIDER_BUSY_RETRY_SECONDS = 30;

export const ON_MODEL_PROVIDER_BUSY_MESSAGE =
  "The image service is busy. Try again.";

const RETRYABLE_STATUSES = new Set([408, 409, 429, 500, 502, 503, 504]);

export class OnModelProviderBusyError extends Error {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds = ON_MODEL_PROVIDER_BUSY_RETRY_SECONDS) {
    super(ON_MODEL_PROVIDER_BUSY_MESSAGE);
    this.name = "OnModelProviderBusyError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function isModerationBlocked(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const record = error as { code?: unknown; error?: { code?: unknown } };

  return (
    record.code === "moderation_blocked" ||
    record.error?.code === "moderation_blocked"
  );
}

function errorStatus(error: unknown) {
  if (!error || typeof error !== "object" || !("status" in error)) {
    return undefined;
  }

  const status = (error as { status?: unknown }).status;

  return typeof status === "number" ? status : undefined;
}

function isConnectionError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  if (
    error.name === "APIConnectionError" ||
    error.name === "APIConnectionTimeoutError"
  ) {
    return true;
  }

  const message = error.message.toLowerCase();
  const cause =
    "cause" in error && error.cause instanceof Error
      ? error.cause.message.toLowerCase()
      : "";
  const code =
    "cause" in error &&
    error.cause &&
    typeof error.cause === "object" &&
    "code" in error.cause
      ? String((error.cause as { code?: string }).code)
      : "";

  return (
    code === "UND_ERR_SOCKET" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "EPIPE" ||
    message.includes("terminated") ||
    message.includes("other side closed") ||
    message.includes("fetch failed") ||
    cause.includes("other side closed") ||
    cause.includes("terminated")
  );
}

function headerValue(error: unknown, name: string) {
  if (!error || typeof error !== "object" || !("headers" in error)) {
    return null;
  }

  const headers = (error as { headers?: unknown }).headers;

  if (!headers) {
    return null;
  }

  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name);
  }

  if (typeof headers === "object") {
    const record = headers as Record<string, unknown>;
    const value = record[name] ?? record[name.toLowerCase()];

    return typeof value === "string" ? value : null;
  }

  return null;
}

function retryAfterMs(error: unknown) {
  const header = headerValue(error, "retry-after");

  if (!header) {
    return null;
  }

  const seconds = Number(header);

  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  const date = Date.parse(header);

  if (Number.isNaN(date)) {
    return null;
  }

  return Math.max(0, date - Date.now());
}

export function isRetryableOnModelProviderError(error: unknown) {
  if (isModerationBlocked(error)) {
    return false;
  }

  const status = errorStatus(error);

  if (status === 400 || status === 401 || status === 403 || status === 422) {
    return false;
  }

  if (status != null && RETRYABLE_STATUSES.has(status)) {
    return true;
  }

  return isConnectionError(error);
}

export function onModelProviderRetryDelayMs(error: unknown, attempt: number) {
  const retryAfter = retryAfterMs(error);

  if (retryAfter != null) {
    return Math.min(retryAfter, 60_000);
  }

  return Math.min(30_000, 1000 * 2 ** attempt);
}

export function onModelProviderBusyRetrySeconds(error: unknown, attempt: number) {
  return Math.min(
    60,
    Math.max(
      15,
      Math.ceil(onModelProviderRetryDelayMs(error, attempt) / 1000),
    ),
  );
}
