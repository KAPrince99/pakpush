import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
import { generateCaptionInputSchema } from "@/schemas/caption/generate-caption.schema";
import { createUiActor } from "@/services/actors";
import { generateCaptionForActor } from "@/services/captions/generate-caption.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

const IDEMPOTENCY_KEY_HEADER = "idempotency-key";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function jsonError(error: unknown) {
  if (error instanceof ZodError) {
    const message =
      error.issues[0]?.message ?? "Invalid caption request.";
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
    logServerError(error, "captions.generate");
  }

  return NextResponse.json(
    { error: { message: safe.message, code: safe.code } },
    { status },
  );
}

function readIdempotencyKey(request: NextRequest): string {
  const raw = request.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() ?? "";
  if (!raw) {
    throw AppError.validation("Idempotency-Key header is required.");
  }
  if (!UUID_RE.test(raw)) {
    throw AppError.validation("Idempotency-Key must be a UUID.");
  }
  return raw;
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
    const input = generateCaptionInputSchema.parse(body);
    const idempotencyKey = readIdempotencyKey(request);
    const data = await generateCaptionForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}
