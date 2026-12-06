import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { z } from "zod";
import { createUiActor } from "@/services/actors";
import {
  deleteUserModelForActor,
  getUserModelForActor,
} from "@/services/user-models";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const userModelIdSchema = z.string().uuid();

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const modelId = userModelIdSchema.parse(id);
    const data = await getUserModelForActor(createUiActor(user.id), modelId);
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "userModels.get");
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const modelId = userModelIdSchema.parse(id);
    await deleteUserModelForActor(createUiActor(user.id), modelId);
    return NextResponse.json({ data: { id: modelId } });
  } catch (error) {
    return jsonRouteError(error, "userModels.delete");
  }
}
