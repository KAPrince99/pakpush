import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError } from "@/lib/api/route-error";
import { virtualTryOnGenerationIdSchema } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import {
  getVirtualTryOnGenerationById,
  toVirtualTryOnGenerationView,
} from "@/services/virtual-try-on-generations";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const generationId = virtualTryOnGenerationIdSchema.parse(id);
    const generation = await getVirtualTryOnGenerationById(
      generationId,
      user.id,
    );
    if (!generation) {
      throw AppError.notFound("Generation not found.");
    }
    return NextResponse.json({
      data: toVirtualTryOnGenerationView(generation),
    });
  } catch (error) {
    return jsonRouteError(error, "virtualTryOn.generations.get");
  }
}
