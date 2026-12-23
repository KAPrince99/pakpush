import "server-only";

import { AppError } from "@/lib/errors";
import type {
  AgentChatResponse,
  AgentChatStreamEvent,
} from "@/schemas/agent/agent-chat.schema";
import type { Actor } from "@/services/actors";
import {
  appendAgentConversationMessageForActor,
  getAgentConversationForActor,
  listAgentConversationHistoryForActor,
  updateAgentConversationActivityForActor,
  updateAgentConversationDraftForActor,
  updateAgentConversationJobForActor,
} from "@/services/agent/agent-conversation.service";
import { runSellerAgentForActor } from "@/services/agent/run-seller-agent.service";
import { AGENT_ACTIVITY } from "@/services/agent/seller-agent-activity";

function continueMessage(jobId: string) {
  return `The on-model image is ready. The job ID is ${jobId}. Check that job, write one shared caption, and prepare the draft. Do not start another On-Model job.`;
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
      reply: "The draft is ready for your approval.",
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

  await updateAgentConversationActivityForActor(
    actor,
    conversation.id,
    AGENT_ACTIVITY.onModelCreated,
  );
  emit?.({ type: "status", text: AGENT_ACTIVITY.onModelCreated });

  const history = await listAgentConversationHistoryForActor(
    actor,
    conversation.id,
  );

  const result = await runSellerAgentForActor(
    actor,
    {
      message: continueMessage(conversation.jobId),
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
      },
    },
    {
      conversationId: conversation.id,
      activeJobId: conversation.jobId,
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
    title: conversation.title,
    reply: result.reply,
    draftId: result.draftId,
    draft: result.draft,
  };
}
