import "server-only";

import { AppError } from "@/lib/errors";
import type {
  AgentChatResponse,
  AgentChatStreamEvent,
} from "@/schemas/agent/agent-chat.schema";
import type { Actor } from "@/services/actors";
import type {
  AgentMessagePart,
  AgentToolPart,
} from "@/schemas/agent/agent-chat.schema";
import {
  appendAgentConversationMessageForActor,
  completeCheckingImageStatusForActor,
  getAgentConversationForActor,
  updateAgentConversationActivityForActor,
  updateAgentConversationDraftForActor,
  updateAgentConversationJobForActor,
} from "@/services/agent/agent-conversation.service";
import {
  checkingImageStatusPart,
  upsertAgentToolPart,
  withAssistantTextPart,
} from "@/services/agent/agent-tool-parts";
import { isAgentPushDummyEnabled } from "@/lib/agent/push-dummy-mode";
import { buildClaudeHistoryForActor } from "@/services/agent/claude-history.service";
import { runDummySellerAgentContinue } from "@/services/agent/dummy-seller-agent.service";
import { runSellerAgentForActor } from "@/services/agent/run-seller-agent.service";
import { AGENT_ACTIVITY } from "@/services/agent/seller-agent-activity";
import { SELLER_AGENT_REPLIES } from "@/services/agent/seller-agent-replies";
import { lastUserMessage } from "@/lib/agent/caption-request";
import { toolPartsFromMessageParts } from "@/services/agent/agent-tool-parts";

function continueMessage(jobId: string, sellerMessage: string | null) {
  const asked = sellerMessage
    ? ` The seller already asked: ${sellerMessage}`
    : "";
  return `The on-model image is ready. The job ID is ${jobId}.${asked} Check that job, write the caption they asked for, and stop. Do not start another On-Model job. Do not list channels. Do not prepare a draft.`;
}

export async function continueAgentChatForActor(
  actor: Actor,
  conversationId: string,
  emit?: (event: AgentChatStreamEvent) => void,
): Promise<AgentChatResponse> {
  if (actor.kind !== "agent") {
    throw AppError.forbidden("This action is only available to the agent.");
  }

  const conversation = await getAgentConversationForActor(actor, conversationId);

  emit?.({
    type: "meta",
    conversationId: conversation.id,
    title: conversation.title,
  });

  if (conversation.draftId && conversation.draft) {
    await updateAgentConversationActivityForActor(
      actor,
      conversation.id,
      AGENT_ACTIVITY.completed,
    );
    emit?.({ type: "status", text: AGENT_ACTIVITY.completed });
    return {
      conversationId: conversation.id,
      title: conversation.title,
      reply: SELLER_AGENT_REPLIES.draftReady,
      draftId: conversation.draft.id,
      draft: conversation.draft,
    };
  }

  if (!conversation.jobId) {
    throw AppError.validation("This chat has no on-model image to finish.");
  }

  if (conversation.jobStatus === "failed") {
    throw AppError.validation(
      conversation.jobError?.trim() ||
        "The on-model image could not be created.",
    );
  }

  if (conversation.jobStatus !== "completed") {
    throw AppError.validation("The on-model image is still being created.");
  }

  await completeCheckingImageStatusForActor(actor, conversation.id, {
    jobId: conversation.jobId,
    status: "completed",
  });
  const checkingDone = checkingImageStatusPart("ok", {
    jobId: conversation.jobId,
    status: "completed",
  });
  emit?.(checkingDone);

  await updateAgentConversationActivityForActor(
    actor,
    conversation.id,
    AGENT_ACTIVITY.onModelCreated,
  );
  emit?.({ type: "status", text: AGENT_ACTIVITY.onModelCreated });

  const history = await buildClaudeHistoryForActor(actor, conversation.id);
  const sellerMessage = lastUserMessage(conversation.messages);

  let parts: AgentMessagePart[] = [];
  const hooks = {
    onActivity: async (text: string) => {
      await updateAgentConversationActivityForActor(
        actor,
        conversation.id,
        text,
      );
      emit?.({ type: "status", text });
    },
    onJob: async (jobId: string) => {
      await updateAgentConversationJobForActor(actor, conversation.id, jobId);
      emit?.({ type: "job", jobId });
    },
    onTool: async (part: AgentToolPart) => {
      if (part.name !== "get_generation_status") {
        parts = upsertAgentToolPart(parts, part);
      }
      emit?.(part);
    },
  };

  const result = isAgentPushDummyEnabled()
    ? await runDummySellerAgentContinue(actor, hooks)
    : await runSellerAgentForActor(
        actor,
        {
          message: continueMessage(conversation.jobId, sellerMessage),
          history,
        },
        hooks,
        {
          conversationId: conversation.id,
          activeJobId: conversation.jobId,
        },
      );

  const captionSucceeded = toolPartsFromMessageParts(parts).some(
    (part) => part.name === "generate_caption" && part.status === "ok",
  );
  const keepCaptionOnly = captionSucceeded && !isAgentPushDummyEnabled();
  const reply = keepCaptionOnly
    ? SELLER_AGENT_REPLIES.captionWritten
    : result.draftId
      ? SELLER_AGENT_REPLIES.draftReady
      : result.reply;
  const draftId = keepCaptionOnly ? null : result.draftId;
  const draft = keepCaptionOnly ? null : result.draft;

  await appendAgentConversationMessageForActor(actor, conversation.id, {
    role: "assistant",
    content: reply,
    parts: withAssistantTextPart(parts, reply),
  });

  if (draftId) {
    await updateAgentConversationDraftForActor(
      actor,
      conversation.id,
      draftId,
    );
    emit?.({ type: "status", text: AGENT_ACTIVITY.completed });
  }

  return {
    conversationId: conversation.id,
    title: conversation.title,
    reply,
    draftId,
    draft,
  };
}
