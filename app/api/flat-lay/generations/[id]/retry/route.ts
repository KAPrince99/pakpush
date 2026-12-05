import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { createUiActor } from "@/services/actors";
import { retryFlatLayGenerationForActor } from "@/services/flat-lay-generations/retry-flat-lay-generation.service";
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
    const generationId = flatLayGenerationIdSchema.parse(id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await retryFlatLayGenerationForActor(
      createUiActor(user.id),
      generationId,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "flatLay.generations.retry");
  }
}
