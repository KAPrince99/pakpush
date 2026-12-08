import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { virtualTryOnGenerationIdSchema } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import { createUiActor } from "@/services/actors";
import { retryVirtualTryOnGenerationForActor } from "@/services/virtual-try-on-generations/retry-virtual-try-on-generation.service";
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
    const generationId = virtualTryOnGenerationIdSchema.parse(id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await retryVirtualTryOnGenerationForActor(
      createUiActor(user.id),
      generationId,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "virtualTryOn.generations.retry");
  }
}
