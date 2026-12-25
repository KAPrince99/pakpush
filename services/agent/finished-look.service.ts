import "server-only";

import { getModelById } from "@/features/models/catalog";
import { agentFoundName } from "@/lib/agent/tool-cards";
import { AppError } from "@/lib/errors";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import type { AgentConversationMessage } from "@/schemas/agent/agent-conversation.schema";
import type { Actor } from "@/services/actors";
import { getAgentConversationJobContextForActor } from "@/services/agent/agent-conversation.service";
import { getCatalogItemForActor } from "@/services/catalog/catalog-item.service";
import { getOnModelGenerationForActor } from "@/services/on-model-generations/on-model-generation-read.service";
import {
  getGenerationStoragePath,
  isCatalogStoragePath,
} from "@/services/storage/generation-storage.service";
import type { OnModelGeneration } from "@/types/on-model-generation";

const CAPTION_INSTRUCTIONS_MAX = 500;

export type FinishedLookGarment = {
  name: string;
};

export type FinishedLook = {
  jobId: string;
  status: "completed";
  model: {
    ref: string;
    name: string;
  };
  garments: {
    top: FinishedLookGarment | null;
    bottom: FinishedLookGarment | null;
  };
  image: {
    ready: true;
    frontUrl: string;
    backUrl?: string;
  };
};

type JobToolContext = {
  topItemId: string | null;
  bottomItemId: string | null;
  topFindName: string | null;
  bottomFindName: string | null;
  modelFindName: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringField(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function jobIdFromTool(part: AgentToolPart) {
  return (
    stringField(asRecord(part.output)?.jobId) ??
    stringField(asRecord(part.input)?.jobId)
  );
}

function catalogItemIdFromStorageUrl(url: string | null, userId: string) {
  if (!url) {
    return null;
  }

  const path = getGenerationStoragePath(url);
  if (!path || !isCatalogStoragePath(path)) {
    return null;
  }

  const segments = path.split("/").filter(Boolean);
  if (segments[0] !== userId) {
    return null;
  }

  const fileName = segments[2] ?? "";
  const itemId = fileName.replace(/\.[^.]+$/, "");
  return itemId || null;
}

function toolParts(message: AgentConversationMessage) {
  return message.parts.filter((part): part is AgentToolPart => part.type === "tool");
}

function jobToolsForConversation(
  messages: AgentConversationMessage[],
  jobId: string,
): AgentToolPart[] {
  const matched = messages
    .map(toolParts)
    .find((tools) =>
      tools.some(
        (part) =>
          (part.name === "start_on_model_generation" ||
            part.name === "get_generation_status") &&
          jobIdFromTool(part) === jobId,
      ),
    );
  if (matched) {
    return matched;
  }

  return (
    [...messages]
      .reverse()
      .map(toolParts)
      .find((tools) =>
        tools.some((part) => part.name === "start_on_model_generation"),
      ) ?? []
  );
}

function findNameForItem(tools: AgentToolPart[], itemId: string | null) {
  if (!itemId) {
    return null;
  }

  for (const part of tools) {
    if (part.name !== "find_catalog_items" || part.status !== "ok") {
      continue;
    }
    const matchId = stringField(asRecord(asRecord(part.output)?.match)?.id);
    const name = agentFoundName(part.output);
    if (matchId === itemId && name) {
      return name;
    }
  }

  return null;
}

function unmatchedFindNames(tools: AgentToolPart[], usedIds: Set<string>) {
  const names: { id: string | null; name: string; type: string | null }[] = [];

  for (const part of tools) {
    if (part.name !== "find_catalog_items" || part.status !== "ok") {
      continue;
    }
    const match = asRecord(asRecord(part.output)?.match);
    const name = agentFoundName(part.output);
    const id = stringField(match?.id);
    if (!name || (id && usedIds.has(id))) {
      continue;
    }
    names.push({
      id,
      name,
      type: stringField(match?.type),
    });
  }

  return names;
}

function jobToolContext(
  messages: AgentConversationMessage[],
  jobId: string,
): JobToolContext {
  const tools = jobToolsForConversation(messages, jobId);
  const start = [...tools]
    .reverse()
    .find((part) => part.name === "start_on_model_generation");
  const startInput = asRecord(start?.input);
  const topItemId = stringField(startInput?.topItemId);
  const bottomItemId = stringField(startInput?.bottomItemId);
  const usedIds = new Set(
    [topItemId, bottomItemId].filter((id): id is string => Boolean(id)),
  );
  const leftover = unmatchedFindNames(tools, usedIds);
  const modelFind = tools.find(
    (part) => part.name === "find_model" && part.status === "ok",
  );

  return {
    topItemId,
    bottomItemId,
    topFindName:
      findNameForItem(tools, topItemId) ??
      leftover.find((entry) => entry.type !== "bottom")?.name ??
      null,
    bottomFindName:
      findNameForItem(tools, bottomItemId) ??
      leftover.find((entry) => entry.type === "bottom")?.name ??
      null,
    modelFindName: modelFind ? agentFoundName(modelFind.output) : null,
  };
}

async function catalogNameForActor(actor: Actor, itemId: string | null) {
  if (!itemId) {
    return null;
  }

  try {
    const item = await getCatalogItemForActor(actor, itemId);
    return item.name.trim() || null;
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      return null;
    }
    throw error;
  }
}

async function resolveGarmentName(
  actor: Actor,
  input: {
    itemId: string | null;
    imageUrl: string | null;
    findName: string | null;
  },
) {
  const fromSavedId = await catalogNameForActor(actor, input.itemId);
  if (fromSavedId) {
    return fromSavedId;
  }

  const pathItemId = catalogItemIdFromStorageUrl(input.imageUrl, actor.userId);
  if (pathItemId && pathItemId !== input.itemId) {
    const fromPath = await catalogNameForActor(actor, pathItemId);
    if (fromPath) {
      return fromPath;
    }
  }

  return input.findName;
}

function resolveModel(generation: OnModelGeneration, findName: string | null) {
  const ref = generation.model_ref?.trim() ?? "";
  if (!ref) {
    return {
      ref: "",
      name: "Unknown",
    };
  }

  const catalogModel = getModelById(ref);
  return {
    ref,
    name: catalogModel?.name ?? findName ?? "Unknown",
  };
}

async function loadOwnedGeneration(actor: Actor, jobId: string) {
  try {
    return await getOnModelGenerationForActor(actor, jobId);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      return null;
    }
    throw error;
  }
}

async function buildFinishedLookFromGeneration(
  actor: Actor,
  generation: OnModelGeneration,
  tools?: JobToolContext,
): Promise<FinishedLook | null> {
  const outputUrl = generation.output_url?.trim() ?? "";
  if (generation.status !== "completed" || !outputUrl) {
    return null;
  }

  const [topName, bottomName] = await Promise.all([
    generation.top_front_url || tools?.topItemId
      ? resolveGarmentName(actor, {
          itemId: tools?.topItemId ?? null,
          imageUrl: generation.top_front_url,
          findName: tools?.topFindName ?? null,
        })
      : Promise.resolve(null),
    generation.bottom_front_url || tools?.bottomItemId
      ? resolveGarmentName(actor, {
          itemId: tools?.bottomItemId ?? null,
          imageUrl: generation.bottom_front_url,
          findName: tools?.bottomFindName ?? null,
        })
      : Promise.resolve(null),
  ]);

  const backUrl = generation.output_back_url?.trim();

  return {
    jobId: generation.id,
    status: "completed",
    model: resolveModel(generation, tools?.modelFindName ?? null),
    garments: {
      top: topName ? { name: topName } : null,
      bottom: bottomName ? { name: bottomName } : null,
    },
    image: {
      ready: true,
      frontUrl: outputUrl,
      ...(backUrl ? { backUrl } : {}),
    },
  };
}

async function supplementMissingLookNames(
  actor: Actor,
  look: FinishedLook,
  tools: JobToolContext,
): Promise<FinishedLook> {
  const [topName, bottomName] = await Promise.all([
    look.garments.top?.name ??
      (await catalogNameForActor(actor, tools.topItemId)) ??
      tools.topFindName,
    look.garments.bottom?.name ??
      (await catalogNameForActor(actor, tools.bottomItemId)) ??
      tools.bottomFindName,
  ]);

  return {
    ...look,
    model:
      look.model.name === "Unknown" && tools.modelFindName
        ? { ...look.model, name: tools.modelFindName }
        : look.model,
    garments: {
      top: topName ? { name: topName } : null,
      bottom: bottomName ? { name: bottomName } : null,
    },
  };
}

export function finishedLookGarmentNames(look: FinishedLook) {
  return [look.garments.top?.name, look.garments.bottom?.name].filter(
    (name): name is string => Boolean(name?.trim()),
  );
}

export function finishedLookCaptionInstructions(look: FinishedLook) {
  const names = finishedLookGarmentNames(look);
  const lines =
    names.length === 0
      ? [
          "Promote the catalog garments shown in the finished image.",
          "",
          "The finished image is the visual reference.",
          "Do not invent garment names.",
        ]
      : names.length === 1
        ? [
            "Promote this catalog garment from the finished look:",
            `${names[0]}.`,
            "",
            "Use the exact garment name provided. Do not invent",
            "or guess the name of the other garment.",
            "The finished image is the visual reference.",
          ]
        : [
            "Promote these catalog garments from the finished look:",
            `${names.join(", ")}.`,
            "",
            "Use the exact garment names provided when referring to",
            "the products being promoted. The finished image is the",
            "visual reference.",
            "",
            "Do not invent, rename, or substitute garment names.",
          ];

  const instructions = lines.join("\n");
  if (instructions.length > CAPTION_INSTRUCTIONS_MAX) {
    throw AppError.validation(
      "The finished-look caption instructions are too long.",
    );
  }

  return instructions;
}

export async function getFinishedLookForJob(
  actor: Actor,
  jobId: string,
): Promise<FinishedLook | null> {
  const generation = await loadOwnedGeneration(actor, jobId);
  if (!generation || generation.id !== jobId) {
    return null;
  }

  return buildFinishedLookFromGeneration(actor, generation);
}

export async function getFinishedLookForConversation(
  actor: Actor,
  conversationId: string,
): Promise<FinishedLook | null> {
  const conversation = await getAgentConversationJobContextForActor(
    actor,
    conversationId,
  );
  if (!conversation.activeJobId) {
    return null;
  }

  const look = await getFinishedLookForJob(actor, conversation.activeJobId);
  if (!look) {
    return null;
  }

  return supplementMissingLookNames(
    actor,
    look,
    jobToolContext(conversation.messages, look.jobId),
  );
}
