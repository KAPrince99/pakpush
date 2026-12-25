import "server-only";

import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta";
import { createAnthropicClient, getAnthropicModel } from "@/lib/ai/agent/anthropic";
import { AppError } from "@/lib/errors";
import type { AgentChatInput, AgentChatRunResult } from "@/schemas/agent/agent-chat.schema";
import type { Actor } from "@/services/actors";
import { getFinishedLookForConversation } from "@/services/agent/finished-look.service";
import {
  getGenerationStatusForAgent,
  readAgentDraft,
  type SellerAgentSession,
} from "@/services/agent/on-model-agent.service";
import {
  SELLER_AGENT_MAX_ITERATIONS,
  sellerAgentSystemPrompt,
} from "@/services/agent/seller-agent-prompt";
import {
  createSellerAgentTools,
  type SellerAgentToolHooks,
} from "@/services/agent/seller-agent-tools";

function textFromMessage(message: BetaMessage): string {
  return message.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

export async function runSellerAgentForActor(
  actor: Actor,
  input: AgentChatInput,
  hooks?: SellerAgentToolHooks,
  context?: {
    conversationId: string;
    activeJobId: string | null;
  },
): Promise<AgentChatRunResult> {
  if (actor.kind !== "agent") {
    throw AppError.forbidden("This action is only available to the agent.");
  }

  const session: SellerAgentSession = {
    draftId: null,
    draft: null,
    conversationId: context?.conversationId ?? input.conversationId ?? null,
    activeJobId: context?.activeJobId ?? null,
    captionWrittenThisTurn: false,
    sellerCaptionRequest: input.message,
  };
  let jobStatus: "pending" | "processing" | "completed" | "failed" | null =
    null;
  if (session.activeJobId) {
    try {
      const current = await getGenerationStatusForAgent(
        actor,
        session.activeJobId,
      );
      jobStatus =
        current.status === "pending" ||
        current.status === "processing" ||
        current.status === "completed" ||
        current.status === "failed"
          ? current.status
          : null;
    } catch {
      jobStatus = null;
    }
  }
  const finishedLook = session.conversationId
    ? await getFinishedLookForConversation(actor, session.conversationId)
    : null;
  const client = createAnthropicClient();
  const history = input.history ?? [];
  const runner = client.beta.messages.toolRunner({
    model: getAnthropicModel(),
    max_tokens: 2048,
    max_iterations: SELLER_AGENT_MAX_ITERATIONS,
    thread: false,
    system: sellerAgentSystemPrompt(
      session.activeJobId,
      jobStatus,
      finishedLook,
    ),
    tools: createSellerAgentTools(actor, session, hooks),
    messages: [
      ...history.map((entry) => ({
        role: entry.role,
        content: entry.content,
      })),
      { role: "user" as const, content: input.message },
    ],
  });

  let finalMessage: BetaMessage | null = null;
  for await (const message of runner) {
    finalMessage = message;
  }

  if (!finalMessage) {
    throw new AppError("The agent finished without a reply.", "INTERNAL", 500);
  }

  const reply =
    textFromMessage(finalMessage) ||
    (finalMessage.stop_reason === "max_tokens"
      ? "The agent hit the reply limit before finishing."
      : "The agent finished without a text reply.");

  const draft =
    session.draft ??
    (session.draftId ? await readAgentDraft(actor, session.draftId) : null);

  return {
    reply,
    draftId: draft?.id ?? null,
    draft,
  };
}
