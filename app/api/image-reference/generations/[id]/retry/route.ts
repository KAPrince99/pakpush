import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import { createUiActor } from "@/services/actors";
import { retryImageReferenceGenerationForActor } from "@/services/image-reference-generations/retry-image-reference-generation.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const generationId = imageReferenceGenerationIdSchema.parse(id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await retryImageReferenceGenerationForActor(
      createUiActor(user.id),
      generationId,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "imageReference.generations.retry");
  }
}
