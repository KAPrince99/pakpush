import "server-only";

import { agentCaptionSheetFromToolOutput } from "@/lib/agent/caption-sheet";
import { agentOnModelJobId } from "@/lib/agent/tool-cards";
import { AppError } from "@/lib/errors";
import type {
  AgentChatHistoryMessage,
  AgentToolPart,
} from "@/schemas/agent/agent-chat.schema";
import type { AgentConversationMessage } from "@/schemas/agent/agent-conversation.schema";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import type { Actor } from "@/services/actors";
import {
  AGENT_CONVERSATION_HISTORY_LIMIT,
  getAgentConversationJobContextForActor,
} from "@/services/agent/agent-conversation.service";
import { toolPartsFromMessageParts } from "@/services/agent/agent-tool-parts";
import { SELLER_AGENT_REPLIES } from "@/services/agent/seller-agent-replies";
import { getOnModelGenerationForActor } from "@/services/on-model-generations/on-model-generation-read.service";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";

const HISTORY_CONTENT_MAX = 8000;

type OwnedJobView = {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  outputUrl: string | null;
};

function lookJobIdFromTurn(tools: AgentToolPart[]) {
  const lookCards = tools.filter(
    (card) =>
      card.name === "start_on_model_generation" ||
      card.name === "get_generation_status",
  );
  if (lookCards.length === 0) {
    return null;
  }

  for (const card of lookCards) {
    const jobId = agentOnModelJobId(card, lookCards);
    if (jobId) {
      return jobId;
    }
  }

  return null;
}

function captionToolFromTurn(tools: AgentToolPart[]) {
  return (
    [...tools]
      .reverse()
      .find((card) => card.name === "generate_caption") ?? null
  );
}

function usableFinishedPhoto(job: OwnedJobView | null) {
  const imageUrl = job?.outputUrl?.trim() ?? "";
  return Boolean(
    job?.status === "completed" && imageUrl && isPublicImageUrl(imageUrl),
  );
}

function trimHistoryContent(content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.length <= HISTORY_CONTENT_MAX
    ? trimmed
    : trimmed.slice(0, HISTORY_CONTENT_MAX);
}

function captionHistoryContent(input: {
  caption: string;
  jobId: string;
  photoAvailable: boolean;
}) {
  const photoLine = input.photoAvailable
    ? "The photo is available in the post sheet."
    : "A finished photo is not available for the post sheet.";

  return [
    SELLER_AGENT_REPLIES.captionWritten + ".",
    "",
    "Caption:",
    `"${input.caption}"`,
    "",
    `This caption belongs to the finished photo from job ${input.jobId}.`,
    photoLine,
  ].join("\n");
}

async function loadOwnedJob(
  actor: Actor,
  jobId: string,
  cache: Map<string, OwnedJobView | null>,
) {
  if (cache.has(jobId)) {
    return cache.get(jobId) ?? null;
  }

  try {
    const generation = await getOnModelGenerationForActor(actor, jobId);
    if (!generation || generation.id !== jobId) {
      cache.set(jobId, null);
      return null;
    }

    const view = toOnModelGenerationView(generation);
    const status =
      view.status === "pending" ||
      view.status === "processing" ||
      view.status === "completed" ||
      view.status === "failed"
        ? view.status
        : null;
    const owned = status
      ? {
          id: generation.id,
          status,
          outputUrl: view.outputUrl,
        }
      : null;
    cache.set(jobId, owned);
    return owned;
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      cache.set(jobId, null);
      return null;
    }
    throw error;
  }
}

async function reconstructAssistantTurn(
  actor: Actor,
  message: AgentConversationMessage,
  cache: Map<string, OwnedJobView | null>,
) {
  const tools = toolPartsFromMessageParts(message.parts);
  const captionTool = captionToolFromTurn(tools);

  if (captionTool?.status === "ok") {
    const stored = agentCaptionSheetFromToolOutput(captionTool.output);
    if (!stored) {
      return message.content;
    }

    const job = await loadOwnedJob(actor, stored.jobId, cache);
    if (!job) {
      return message.content;
    }

    return captionHistoryContent({
      caption: stored.caption,
      jobId: stored.jobId,
      photoAvailable: usableFinishedPhoto(job),
    });
  }

  if (captionTool?.status === "error") {
    return message.content;
  }

  const lookJobId = lookJobIdFromTurn(tools);
  if (!lookJobId) {
    return message.content;
  }

  const job = await loadOwnedJob(actor, lookJobId, cache);
  if (!job) {
    return message.content;
  }

  if (job.status === "pending" || job.status === "processing") {
    return SELLER_AGENT_REPLIES.onModelProcessing;
  }

  if (job.status === "failed") {
    return "The look generation failed.";
  }

  if (!usableFinishedPhoto(job)) {
    return "The look is completed. A finished photo is not available.";
  }

  return `The look has finished. Job ID: ${job.id}.`;
}

export async function buildClaudeHistoryForActor(
  actor: Actor,
  conversationId: string,
): Promise<AgentChatHistoryMessage[]> {
  const conversation = await getAgentConversationJobContextForActor(
    actor,
    conversationId,
  );
  const cache = new Map<string, OwnedJobView | null>();
  const history: AgentChatHistoryMessage[] = [];

  for (const message of conversation.messages) {
    const content =
      message.role === "assistant"
        ? await reconstructAssistantTurn(actor, message, cache)
        : message.content;
    const trimmed = trimHistoryContent(content);
    if (!trimmed) {
      continue;
    }
    history.push({
      role: message.role,
      content: trimmed,
    });
  }

  return history.slice(-AGENT_CONVERSATION_HISTORY_LIMIT);
}
