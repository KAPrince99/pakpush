import "server-only";

import { AppError } from "@/lib/errors";
import type {
  AgentChatInput,
  AgentChatResponse,
  AgentChatStreamEvent,
  AgentMessagePart,
  AgentToolPart,
} from "@/schemas/agent/agent-chat.schema";
import {
  checkingImageStatusPart,
  toolPartsFromMessageParts,
  upsertAgentToolPart,
  withAssistantTextPart,
} from "@/services/agent/agent-tool-parts";
import type { Actor } from "@/services/actors";
import {
  appendAgentConversationMessageForActor,
  getOrCreateAgentConversationForActor,
  titleFromAgentMessage,
  updateAgentConversationActivityForActor,
  updateAgentConversationDraftForActor,
  updateAgentConversationJobForActor,
  updateAgentConversationTitleForActor,
} from "@/services/agent/agent-conversation.service";
import { isAgentPushDummyEnabled } from "@/lib/agent/push-dummy-mode";
import { buildClaudeHistoryForActor } from "@/services/agent/claude-history.service";
import { runDummySellerAgentSend } from "@/services/agent/dummy-seller-agent.service";
import { runSellerAgentForActor } from "@/services/agent/run-seller-agent.service";
import { AGENT_ACTIVITY } from "@/services/agent/seller-agent-activity";
import { SELLER_AGENT_REPLIES } from "@/services/agent/seller-agent-replies";

function jobStartedThisTurn(parts: AgentMessagePart[], startedJobId: string | null) {
  if (startedJobId) {
    return true;
  }

  return toolPartsFromMessageParts(parts).some(
    (part) => part.name === "start_on_model_generation" && part.status === "ok",
  );
}

function captionSucceededThisTurn(parts: AgentMessagePart[]) {
  return toolPartsFromMessageParts(parts).some(
    (part) => part.name === "generate_caption" && part.status === "ok",
  );
}

function sendReplyForTurn(input: {
  reply: string;
  draftId: string | null;
  jobStarted: boolean;
  captionSucceeded: boolean;
}) {
  if (input.captionSucceeded) {
    return SELLER_AGENT_REPLIES.captionWritten;
  }

  if (input.draftId) {
    return SELLER_AGENT_REPLIES.draftReady;
  }

  if (input.jobStarted) {
    return SELLER_AGENT_REPLIES.onModelProcessing;
  }

  return input.reply;
}

export async function sendAgentChatForActor(
  actor: Actor,
  input: AgentChatInput,
  emit?: (event: AgentChatStreamEvent) => void,
): Promise<AgentChatResponse> {
  if (actor.kind !== "agent") {
    throw AppError.forbidden("This action is only available to the agent.");
  }

  const conversation = await getOrCreateAgentConversationForActor(
    actor,
    input.conversationId,
    input.message,
  );
  const history = await buildClaudeHistoryForActor(actor, conversation.id);

  await appendAgentConversationMessageForActor(actor, conversation.id, {
    role: "user",
    content: input.message,
  });

  const title =
    conversation.title === "New chat" || !input.conversationId
      ? titleFromAgentMessage(input.message)
      : conversation.title;

  if (!input.conversationId || conversation.title === "New chat") {
    await updateAgentConversationTitleForActor(actor, conversation.id, title);
  }

  emit?.({
    type: "meta",
    conversationId: conversation.id,
    title,
  });

  let parts: AgentMessagePart[] = [];
  let activeJobId = conversation.active_job_id;
  let startedJobId: string | null = null;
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
      startedJobId = jobId;
      activeJobId = jobId;
      await updateAgentConversationJobForActor(actor, conversation.id, jobId);
      emit?.({ type: "job", jobId });
      emit?.({ type: "status", text: "Creating the on-model image" });
    },
    onTool: async (part: AgentToolPart) => {
      parts = upsertAgentToolPart(parts, part);
      emit?.(part);
    },
  };

  const result = isAgentPushDummyEnabled()
    ? await runDummySellerAgentSend(actor, hooks)
    : await runSellerAgentForActor(
        actor,
        {
          message: input.message,
          history,
        },
        hooks,
        {
          conversationId: conversation.id,
          activeJobId: conversation.active_job_id,
        },
      );

  const hasCheckingStatus = toolPartsFromMessageParts(parts).some(
    (part) => part.name === "get_generation_status",
  );
  if (startedJobId && !hasCheckingStatus) {
    const checking = checkingImageStatusPart("running", {
      jobId: activeJobId,
      status: "processing",
    });
    parts = upsertAgentToolPart(parts, checking);
    emit?.(checking);
  }

  const captionSucceeded = captionSucceededThisTurn(parts);
  const jobStarted = jobStartedThisTurn(parts, startedJobId);
  const reply = sendReplyForTurn({
    reply: result.reply,
    draftId: result.draftId,
    jobStarted,
    captionSucceeded,
  });
  const draftId = captionSucceeded ? null : result.draftId;
  const draft = captionSucceeded ? null : result.draft;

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
    title,
    reply,
    draftId,
    draft,
  };
}
