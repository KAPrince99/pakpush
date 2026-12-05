import { NextResponse, type NextRequest } from "next/server";
import { ZodError, z } from "zod";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
import {
  IDEMPOTENCY_KEY_HEADER,
  parseIdempotencyKeyHeader,
} from "@/lib/http/idempotency-key";
import { createUiActor } from "@/services/actors";
import { cancelScheduledBufferPublishForActor } from "@/services/buffer/buffer-publish.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

const attemptIdSchema = z.string().uuid();

function jsonError(error: unknown) {
  if (error instanceof ZodError) {
    const message =
      error.issues[0]?.message ?? "Invalid Buffer cancel request.";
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
        : 500;

  if (!(error instanceof AppError) || error.code === "INTERNAL") {
    logServerError(error, "buffer.publishAttempts.cancel");
  }

  return NextResponse.json(
    { error: { message: safe.message, code: safe.code } },
    { status },
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const attemptId = attemptIdSchema.parse(id);
    const idempotencyKey = parseIdempotencyKeyHeader(
      request.headers.get(IDEMPOTENCY_KEY_HEADER),
    );
    const data = await cancelScheduledBufferPublishForActor(
      createUiActor(user.id),
      attemptId,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}
