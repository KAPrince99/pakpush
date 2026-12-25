import "server-only";

import {
  agentCaptionDraftIdFromToolOutput,
  agentCaptionSheetFromToolOutput,
  type AgentCaptionSheetView,
} from "@/lib/agent/caption-sheet";
import { AppError } from "@/lib/errors";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";
import type { Actor } from "@/services/actors";
import {
  getAgentConversationForActor,
  setAgentCaptionToolDraftIdForActor,
} from "@/services/agent/agent-conversation.service";
import { readPrepareContentDraftForActor } from "@/services/buffer";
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

async function ownedCaptionDraft(
  actor: Actor,
  output: unknown,
): Promise<PrepareContentDraft | null> {
  const draftId = agentCaptionDraftIdFromToolOutput(output);
  if (!draftId) {
    return null;
  }

  try {
    return await readPrepareContentDraftForActor(actor, draftId);
  } catch {
    return null;
  }
}

export async function getAgentCaptionSheetForActor(
  actor: Actor,
  conversationId: string,
  toolId: string,
): Promise<AgentCaptionSheetView> {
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
    draft: await ownedCaptionDraft(actor, tool.output),
  };
}

export async function setAgentCaptionSheetDraftForActor(
  actor: Actor,
  conversationId: string,
  toolId: string,
  draftId: string | null,
): Promise<AgentCaptionSheetView> {
  await getAgentCaptionSheetForActor(actor, conversationId, toolId);

  if (draftId) {
    await readPrepareContentDraftForActor(actor, draftId);
  }

  await setAgentCaptionToolDraftIdForActor(
    actor,
    conversationId,
    toolId,
    draftId,
  );

  return getAgentCaptionSheetForActor(actor, conversationId, toolId);
}
