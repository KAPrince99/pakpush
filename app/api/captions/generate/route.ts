import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
import { generateCaptionInputSchema } from "@/schemas/caption/generate-caption.schema";
import { generateCaptionForUser } from "@/services/captions/generate-caption.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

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
    error instanceof AppError ? error.statusCode : safe.code === "UNAUTHORIZED" ? 401 : 500;

  if (!(error instanceof AppError) || error.code === "INTERNAL") {
    logServerError(error, "captions.generate");
  }

  return NextResponse.json(
    { error: { message: safe.message, code: safe.code } },
    { status },
  );
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body: unknown = await request.json();
    const input = generateCaptionInputSchema.parse(body);
    const data = await generateCaptionForUser(user.id, input);
    return NextResponse.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}
