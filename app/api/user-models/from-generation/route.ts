import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { addUserModelFromGenerationSchema } from "@/schemas/user-models/user-model.schema";
import { createUiActor } from "@/services/actors";
import { addUserModelFromGenerationForActor } from "@/services/user-models";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      throw AppError.validation(
        "Save as model expects application/json.",
      );
    }

    const body = await request.json();
    const input = addUserModelFromGenerationSchema.parse(body);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await addUserModelFromGenerationForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "userModels.fromGeneration");
  }
}
