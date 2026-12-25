import "server-only";

import {
  agentCaptionSheetFromToolOutput,
  type AgentCaptionSheet,
} from "@/lib/agent/caption-sheet";
import { AppError } from "@/lib/errors";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import type { Actor } from "@/services/actors";
import { getAgentConversationForActor } from "@/services/agent/agent-conversation.service";
import { getOnModelGenerationForActor } from "@/services/on-model-generations/on-model-generation-read.service";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";

function captionToolFromConversation(
  messages: Array<{ parts: Array<{ type: string }> }>,
  toolId: string,
) {
  for (const message of messages) {
    for (const part of message.parts) {
      if (
        part.type === "tool" &&
        "id" in part &&
        part.id === toolId &&
        "name" in part &&
        part.name === "generate_caption"
      ) {
        return part as AgentToolPart;
      }
    }
  }

  return null;
}

export async function getAgentCaptionSheetForActor(
  actor: Actor,
  conversationId: string,
  toolId: string,
): Promise<AgentCaptionSheet> {
  const conversation = await getAgentConversationForActor(actor, conversationId);
  const tool = captionToolFromConversation(conversation.messages, toolId);

  if (!tool || tool.status !== "ok") {
    throw AppError.notFound("That caption is no longer available.");
  }

  const stored = agentCaptionSheetFromToolOutput(tool.output);
  if (!stored) {
    throw AppError.validation("That caption is not ready for the post sheet.");
  }

  const generation = await getOnModelGenerationForActor(actor, stored.jobId);
  const view = toOnModelGenerationView(generation);
  const imageUrl = view.outputUrl?.trim() ?? "";

  if (view.status !== "completed" || !imageUrl || !isPublicImageUrl(imageUrl)) {
    throw AppError.validation("That look is not ready for the post sheet.");
  }

  return {
    jobId: view.id,
    caption: stored.caption,
    imageUrl,
  };
}
