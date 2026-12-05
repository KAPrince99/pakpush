import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError } from "@/lib/api/route-error";
import { detectFlatLayProductsActionInputSchema } from "@/schemas/flat-lay/product-detection.schema";
import { createUiActor } from "@/services/actors";
import { detectFlatLayProductsForActor } from "@/services/flat-lay-generations/detect-flat-lay-products.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw AppError.validation("Request body must be valid JSON.");
    }
    const input = detectFlatLayProductsActionInputSchema.parse(body);
    const data = await detectFlatLayProductsForActor(
      createUiActor(user.id),
      input,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "flatLay.detectProducts");
  }
}
