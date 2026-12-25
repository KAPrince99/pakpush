import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { AppError } from "@/lib/errors";
import { agentConversationIdSchema } from "@/schemas/agent/agent-conversation.schema";
import { createUiActor } from "@/services/actors";
import { getAgentCaptionSheetForActor } from "@/services/agent/agent-caption-sheet.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const conversationId = agentConversationIdSchema.parse(id);
    const toolId = request.nextUrl.searchParams.get("toolId")?.trim() ?? "";
    if (!toolId) {
      throw AppError.validation("A caption tool id is required.");
    }

    const data = await getAgentCaptionSheetForActor(
      createUiActor(user.id),
      conversationId,
      toolId,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "agent.conversations.captionSheet");
  }
}
