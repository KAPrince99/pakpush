import { NextResponse, type NextRequest } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { AppError } from "@/lib/errors";
import { agentConversationIdSchema } from "@/schemas/agent/agent-conversation.schema";
import { createUiActor } from "@/services/actors";
import {
  getAgentCaptionSheetForActor,
  setAgentCaptionSheetDraftForActor,
} from "@/services/agent/agent-caption-sheet.service";
import { requireCurrentUser } from "@/services/users";
import { z } from "zod";

export const runtime = "nodejs";

const captionSheetDraftSchema = z.object({
  draftId: z.string().uuid().nullable(),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

function captionToolIdFromRequest(request: NextRequest) {
  const toolId = request.nextUrl.searchParams.get("toolId")?.trim() ?? "";
  if (!toolId) {
    throw AppError.validation("A caption tool id is required.");
  }
  return toolId;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const conversationId = agentConversationIdSchema.parse(id);
    const toolId = captionToolIdFromRequest(request);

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

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const conversationId = agentConversationIdSchema.parse(id);
    const toolId = captionToolIdFromRequest(request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw AppError.validation("Request body must be valid JSON.");
    }
    const input = captionSheetDraftSchema.parse(body);

    const data = await setAgentCaptionSheetDraftForActor(
      createUiActor(user.id),
      conversationId,
      toolId,
      input.draftId,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "agent.conversations.captionSheetDraft");
  }
}
