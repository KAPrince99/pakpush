import "server-only";

import { AppError } from "@/lib/errors";
import type {
  AgentChatInput,
  AgentChatResponse,
  AgentChatStreamEvent,
} from "@/schemas/agent/agent-chat.schema";
import type { Actor } from "@/services/actors";
import {
  appendAgentConversationMessageForActor,
  getOrCreateAgentConversationForActor,
  listAgentConversationHistoryForActor,
  titleFromAgentMessage,
  updateAgentConversationActivityForActor,
  updateAgentConversationDraftForActor,
  updateAgentConversationJobForActor,
  updateAgentConversationTitleForActor,
} from "@/services/agent/agent-conversation.service";
import { runSellerAgentForActor } from "@/services/agent/run-seller-agent.service";
import { AGENT_ACTIVITY } from "@/services/agent/seller-agent-activity";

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
  const history = await listAgentConversationHistoryForActor(
    actor,
    conversation.id,
  );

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

  const result = await runSellerAgentForActor(
    actor,
    {
      message: input.message,
      history,
    },
    {
      onActivity: async (text) => {
        await updateAgentConversationActivityForActor(
          actor,
          conversation.id,
          text,
        );
        emit?.({ type: "status", text });
      },
      onJob: async (jobId) => {
        await updateAgentConversationJobForActor(actor, conversation.id, jobId);
        emit?.({ type: "job", jobId });
        emit?.({ type: "status", text: "Creating the on-model image" });
      },
    },
    {
      conversationId: conversation.id,
      activeJobId: conversation.active_job_id,
    },
  );

  await appendAgentConversationMessageForActor(actor, conversation.id, {
    role: "assistant",
    content: result.reply,
  });

  if (result.draftId) {
    await updateAgentConversationDraftForActor(
      actor,
      conversation.id,
      result.draftId,
    );
    emit?.({ type: "status", text: AGENT_ACTIVITY.completed });
  }

  return {
    conversationId: conversation.id,
    title,
    reply: result.reply,
    draftId: result.draftId,
    draft: result.draft,
  };
}
