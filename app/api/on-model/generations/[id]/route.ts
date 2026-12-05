import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError } from "@/lib/api/route-error";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import {
  getOnModelGenerationById,
  toOnModelGenerationView,
} from "@/services/on-model-generations";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const generationId = onModelGenerationIdSchema.parse(id);
    const generation = await getOnModelGenerationById(generationId, user.id);
    if (!generation) {
      throw AppError.notFound("Generation not found.");
    }
    return NextResponse.json({ data: toOnModelGenerationView(generation) });
  } catch (error) {
    return jsonRouteError(error, "onModel.generations.get");
  }
}
