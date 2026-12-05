import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import { createUiActor } from "@/services/actors";
import { retryOnModelGenerationForActor } from "@/services/on-model-generations/retry-on-model-generation.service";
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
    const generationId = onModelGenerationIdSchema.parse(id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await retryOnModelGenerationForActor(
      createUiActor(user.id),
      generationId,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "onModel.generations.retry");
  }
}
