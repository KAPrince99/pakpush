import { NextResponse } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { createUiActor } from "@/services/actors";
import { listUserModelsForActor } from "@/services/user-models";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const data = await listUserModelsForActor(createUiActor(user.id));
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "userModels.list");
  }
}
