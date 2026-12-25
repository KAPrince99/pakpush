import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { agentConversationIdSchema } from "@/schemas/agent/agent-conversation.schema";
import { createUiActor } from "@/services/actors";
import {
  deleteAgentConversationForActor,
  getAgentConversationForActor,
} from "@/services/agent/agent-conversation.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const conversationId = agentConversationIdSchema.parse(id);
    const data = await getAgentConversationForActor(
      createUiActor(user.id),
      conversationId,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "agent.conversations.get");
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const conversationId = agentConversationIdSchema.parse(id);
    const data = await deleteAgentConversationForActor(
      createUiActor(user.id),
      conversationId,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "agent.conversations.delete");
  }
}
