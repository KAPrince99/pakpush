import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, logServerError, toSafeError } from "@/lib/errors";

export function jsonRouteError(error: unknown, logLabel: string) {
  if (error instanceof ZodError) {
    const message = error.issues[0]?.message ?? "Invalid request.";
    return NextResponse.json(
      { error: { message, code: "VALIDATION" } },
      { status: 400 },
    );
  }

  const safe = toSafeError(error);
  const status =
    error instanceof AppError
      ? error.statusCode
      : safe.code === "UNAUTHORIZED"
        ? 401
        : safe.code === "CONFLICT"
          ? 409
          : safe.code === "NOT_FOUND"
            ? 404
            : 500;

  if (!(error instanceof AppError) || error.code === "INTERNAL") {
    logServerError(error, logLabel);
  }

  return NextResponse.json(
    { error: { message: safe.message, code: safe.code } },
    { status },
  );
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readIdempotencyKey(headerValue: string | null): string {
  const raw = headerValue?.trim() ?? "";
  if (!raw) {
    throw AppError.validation("Idempotency-Key header is required.");
  }
  if (!UUID_RE.test(raw)) {
    throw AppError.validation("Idempotency-Key must be a UUID.");
  }
  return raw;
}
