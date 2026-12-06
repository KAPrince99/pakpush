import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError } from "@/lib/api/route-error";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import {
  getImageReferenceGenerationById,
  toImageReferenceGenerationView,
} from "@/services/image-reference-generations";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const generationId = imageReferenceGenerationIdSchema.parse(id);
    const generation = await getImageReferenceGenerationById(
      generationId,
      user.id,
    );
    if (!generation) {
      throw AppError.notFound("Generation not found.");
    }
    return NextResponse.json({
      data: toImageReferenceGenerationView(generation),
    });
  } catch (error) {
    return jsonRouteError(error, "imageReference.generations.get");
  }
}
