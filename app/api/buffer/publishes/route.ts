import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
import {
  IDEMPOTENCY_KEY_HEADER,
  parseIdempotencyKeyHeader,
} from "@/lib/http/idempotency-key";
import { publishPreparedBufferPostsStructuralSchema } from "@/schemas/buffer/prepared-content.schema";
import { createUiActor } from "@/services/actors";
import { publishPreparedBufferPostsForActor } from "@/services/buffer/buffer-publish.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

function jsonError(error: unknown) {
  if (error instanceof ZodError) {
    const message =
      error.issues[0]?.message ?? "Invalid Buffer publish request.";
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
    logServerError(error, "buffer.publishes");
  }

  return NextResponse.json(
    { error: { message: safe.message, code: safe.code } },
    { status },
  );
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw AppError.validation("Request body must be valid JSON.");
    }
    const input = publishPreparedBufferPostsStructuralSchema.parse(body);
    const idempotencyKey = parseIdempotencyKeyHeader(
      request.headers.get(IDEMPOTENCY_KEY_HEADER),
    );
    const data = await publishPreparedBufferPostsForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}
