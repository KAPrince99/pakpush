import { NextResponse } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { createUiActor } from "@/services/actors";
import { listAgentConversationsForActor } from "@/services/agent/agent-conversation.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const data = await listAgentConversationsForActor(createUiActor(user.id));
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "agent.conversations.list");
  }
}
