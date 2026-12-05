import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError } from "@/lib/api/route-error";
import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import {
  getFlatLayGenerationById,
  toFlatLayGenerationView,
} from "@/services/flat-lay-generations";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const generationId = flatLayGenerationIdSchema.parse(id);
    const generation = await getFlatLayGenerationById(generationId, user.id);
    if (!generation) {
      throw AppError.notFound("Generation not found.");
    }
    return NextResponse.json({ data: toFlatLayGenerationView(generation) });
  } catch (error) {
    return jsonRouteError(error, "flatLay.generations.get");
  }
}
