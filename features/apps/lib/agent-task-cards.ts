import { APP_ROUTES } from "@/features/auth/constants";
import {
  agentFoundName,
  agentOnModelJobId,
  agentUpdateLabel,
  CHECKING_IMAGE_STATUS_ID,
  isAgentFindToolName,
  legacyBackgroundLabel,
  summarizeAgentToolCard,
} from "@/lib/agent/tool-cards";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import type { AgentConversationMessage } from "@/schemas/agent/agent-conversation.schema";
import { agentCaptionSheetFromToolOutput } from "@/lib/agent/caption-sheet";
import { SELLER_AGENT_REPLIES } from "@/services/agent/seller-agent-replies";

export type AgentUpdateRow = {
  id: string;
  label: string;
  /** `note` is a finished lookup that chose nothing, so it gets no check. */
  status: AgentToolPart["status"] | "note";
  summary: string | null;
  jobId?: string | null;
  href?: string | null;
  captionToolId?: string | null;
};

function onModelLibraryHref(jobId: string) {
  return `${APP_ROUTES.library}/on-model/${jobId}`;
}

function generationLibraryLink(
  card: AgentToolPart,
  cards: AgentToolPart[],
): Pick<AgentUpdateRow, "jobId" | "href"> {
  if (
    card.status !== "ok" ||
    (card.name !== "start_on_model_generation" &&
      card.name !== "get_generation_status")
  ) {
    return {};
  }

  const jobId = agentOnModelJobId(card, cards);
  if (!jobId) {
    return {};
  }

  return {
    jobId,
    href: onModelLibraryHref(jobId),
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isLegacyListCard(card: AgentToolPart) {
  return (
    card.name === "list_catalog_items" ||
    card.name === "list_models_and_backgrounds"
  );
}

export function updateContextFromCards(cards: AgentToolPart[]) {
  const catalog = [...cards]
    .reverse()
    .find((card) => card.name === "list_catalog_items");
  const models = [...cards]
    .reverse()
    .find((card) => card.name === "list_models_and_backgrounds");
  const start = [...cards]
    .reverse()
    .find((card) => card.name === "start_on_model_generation");
  const catalogOutput = asRecord(catalog?.output);
  const modelsOutput = asRecord(models?.output);

  return {
    catalogItems: catalogOutput?.items,
    models: modelsOutput?.models,
    backgrounds: modelsOutput?.backgrounds,
    startInput: start?.input,
  };
}

export function agentUpdateRows(
  cards: AgentToolPart[],
  contextCards: AgentToolPart[] = cards,
): AgentUpdateRow[] {
  const context = updateContextFromCards(contextCards);
  const hasGenerationStatus = cards.some(
    (card) => card.name === "get_generation_status",
  );

  return cards.flatMap((card): AgentUpdateRow[] => {
    if (card.name === "start_on_model_generation" && hasGenerationStatus) {
      return [];
    }

    const label = agentUpdateLabel(card, context);
    const summary =
      card.name === "generate_caption" ? null : summarizeAgentToolCard(card);
    const captionSheet =
      card.name === "generate_caption" && card.status === "ok"
        ? agentCaptionSheetFromToolOutput(card.output)
        : null;

    if (
      card.status === "ok" &&
      ((isAgentFindToolName(card.name) && !agentFoundName(card.output)) ||
        (isLegacyListCard(card) && !context.startInput))
    ) {
      return [{ id: card.id, label, status: "note" as const, summary }];
    }

    if (card.name === "list_models_and_backgrounds" && card.status === "ok") {
      const backgroundLabel = legacyBackgroundLabel(card.output, context);
      return [
        { id: `${card.id}-model`, label, status: card.status, summary },
        ...(backgroundLabel
          ? [
              {
                id: `${card.id}-background`,
                label: backgroundLabel,
                status: card.status,
                summary,
              },
            ]
          : []),
      ];
    }

    return [
      {
        id: card.id,
        label,
        status: card.status,
        summary,
        ...generationLibraryLink(card, cards),
        ...(captionSheet ? { captionToolId: card.id } : {}),
      },
    ];
  });
}

export function toolCardsFromMessages(
  messages: Array<{ parts: AgentConversationMessage["parts"] }>,
) {
  return messages.flatMap((message) =>
    message.parts.filter((part): part is AgentToolPart => part.type === "tool"),
  );
}

function replaceToolPart(
  message: AgentConversationMessage,
  part: AgentToolPart,
): AgentConversationMessage {
  const existing = message.parts.findIndex(
    (entry) =>
      entry.type === "tool" &&
      (entry.id === part.id ||
        (part.name === "get_generation_status" &&
          entry.name === "get_generation_status")),
  );
  if (existing === -1) {
    return message;
  }

  return {
    ...message,
    parts: message.parts.map((entry, entryIndex) =>
      entryIndex === existing
        ? { ...part, id: entry.type === "tool" ? entry.id : part.id }
        : entry,
    ),
  };
}

export function upsertConversationToolPart(
  messages: AgentConversationMessage[],
  part: AgentToolPart,
  pendingId: string,
): AgentConversationMessage[] {
  const existingMessageIndex = messages.findIndex((message) =>
    message.parts.some(
      (entry) =>
        entry.type === "tool" &&
        (entry.id === part.id ||
          (part.name === "get_generation_status" &&
            entry.name === "get_generation_status")),
    ),
  );
  if (existingMessageIndex !== -1) {
    return messages.map((message, index) =>
      index === existingMessageIndex ? replaceToolPart(message, part) : message,
    );
  }

  const pendingIndex = messages.findIndex((message) => message.id === pendingId);
  if (pendingIndex === -1) {
    return [
      ...messages,
      {
        id: pendingId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
        parts: [part],
      },
    ];
  }

  return messages.map((message, index) => {
    if (index !== pendingIndex) {
      return message;
    }
    return {
      ...message,
      parts: [...message.parts, part],
    };
  });
}

export function withGenerationStatusCard(
  cards: AgentToolPart[],
  jobStatus: "pending" | "processing" | "completed" | "failed" | null,
): AgentToolPart[] {
  if (!jobStatus) {
    return cards;
  }

  const checkingIndex = cards.findIndex(
    (card) => card.name === "get_generation_status",
  );
  const nextStatus =
    jobStatus === "completed"
      ? "ok"
      : jobStatus === "failed"
        ? "error"
        : "running";

  if (checkingIndex === -1) {
    if (jobStatus === "pending" || jobStatus === "processing") {
      return [
        ...cards,
        {
          type: "tool" as const,
          id: CHECKING_IMAGE_STATUS_ID,
          name: "get_generation_status" as const,
          status: "running" as const,
        },
      ];
    }
    return cards;
  }

  return cards.map((card, index) =>
    index === checkingIndex ? { ...card, status: nextStatus } : card,
  );
}

function assistantToolParts(
  parts: AgentConversationMessage["parts"],
): AgentToolPart[] {
  return parts.filter((part): part is AgentToolPart => part.type === "tool");
}

export function displayedAssistantReply(
  message: {
    content: string;
    parts: AgentConversationMessage["parts"];
  },
  context: {
    jobStatus: "pending" | "processing" | "completed" | "failed" | null;
  },
) {
  const tools = assistantToolParts(message.parts);
  const hasDraftRow = tools.some(
    (part) => part.name === "prepare_post_draft" && part.status === "ok",
  );
  const hasCaptionRow = tools.some(
    (part) => part.name === "generate_caption" && part.status === "ok",
  );
  const hasWaitRow = tools.some(
    (part) => part.name === "get_generation_status",
  );

  if (hasDraftRow) {
    return SELLER_AGENT_REPLIES.draftReady;
  }

  if (hasCaptionRow) {
    return SELLER_AGENT_REPLIES.captionWritten;
  }

  if (hasWaitRow) {
    if (context.jobStatus === "completed" || context.jobStatus === "failed") {
      return null;
    }
    return SELLER_AGENT_REPLIES.onModelProcessing;
  }

  return message.content || null;
}
