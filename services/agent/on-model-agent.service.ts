import "server-only";

import { randomUUID } from "node:crypto";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { getModelById } from "@/features/models/catalog";
import {
  isOnModelBackgroundSceneId,
} from "@/features/on-model/background-scenes";
import {
  DEFAULT_ON_MODEL_BACKGROUND_PRESET,
  STUDIO_BACKGROUND_PRESET_IDS,
} from "@/features/studio-shell/generation-options";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import { AppError } from "@/lib/errors";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";
import type { Actor } from "@/services/actors";
import {
  hasBufferConnectionForActor,
  listBufferChannelsForActor,
  readPrepareContentDraftForActor,
  savePrepareContentDraftForActor,
} from "@/services/buffer";
import { getCatalogItemForActor, listCatalogItemsForActor } from "@/services/catalog/catalog-item.service";
import { findByName } from "@/services/agent/find-by-name";
import {
  finishedLookCaptionInstructions,
  finishedLookGarmentNames,
  getFinishedLookForJob,
} from "@/services/agent/finished-look.service";
import { generateCaptionForActor } from "@/services/captions/generate-caption.service";
import {
  listOnModelBackgrounds,
  listOnModelModelsForActor,
} from "@/services/on-model";
import { createOnModelGenerationForActor } from "@/services/on-model-generations/create-on-model-generation.service";
import {
  getOnModelGenerationForActor,
  listCompletedOnModelGenerationsForUser,
} from "@/services/on-model-generations/on-model-generation-read.service";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";

export type SellerAgentSession = {
  draftId: string | null;
  draft: PrepareContentDraft | null;
  conversationId: string | null;
  activeJobId: string | null;
  captionWrittenThisTurn?: boolean;
  sellerCaptionRequest?: string | null;
};

function isStudioBackgroundPresetId(
  value: string,
): value is (typeof STUDIO_BACKGROUND_PRESET_IDS)[number] {
  return (STUDIO_BACKGROUND_PRESET_IDS as readonly string[]).includes(value);
}

function isOnModelPresetModelId(
  value: string,
): value is (typeof IMAGE_REFERENCE_MODEL_IDS)[number] {
  return (IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(value);
}

const CATALOG_KIND_WORDS = [
  "bottom",
  "clothe",
  "clothing",
  "garment",
  "item",
  "outfit",
  "top",
];

export async function findCatalogItemsForAgent(
  actor: Actor,
  input: { name?: string },
) {
  const items = await listCatalogItemsForActor(actor);
  return findByName({
    entries: items.map((item) => ({
      id: item.id,
      name: item.name,
      type: item.type,
      imageUrl: item.imageUrl,
    })),
    name: input.name,
    toOption: (item) => ({ name: item.name, type: item.type }),
    kindWords: CATALOG_KIND_WORDS,
    narrow: (entries, queryTokens) => {
      const wantsBottom = queryTokens.includes("bottom");
      const wantsTop = queryTokens.includes("top");
      if (wantsBottom === wantsTop) {
        return entries;
      }
      return entries.filter((item) =>
        wantsBottom ? item.type === "bottom" : item.type !== "bottom",
      );
    },
  });
}

export function findModelForAgent(actor: Actor, input: { name?: string }) {
  return findByName({
    entries: listOnModelModelsForActor(actor).map((model) => ({
      id: model.id,
      name: model.name,
    })),
    name: input.name,
    toOption: (model) => ({ name: model.name }),
    kindWords: ["model"],
  });
}

export function findBackgroundForAgent(
  _actor: Actor,
  input: { name?: string },
) {
  return findByName({
    entries: listOnModelBackgrounds().map((background) => ({
      id: background.id,
      name: background.label,
      kind: background.kind,
    })),
    name: input.name,
    toOption: (background) => ({ name: background.name }),
    kindWords: ["backdrop", "background", "scene"],
  });
}

export async function listChannelsForAgent(actor: Actor) {
  const connected = await hasBufferConnectionForActor(actor);
  if (!connected) {
    throw AppError.validation("Connect Buffer before listing channels.");
  }

  const channels = await listBufferChannelsForActor(actor);
  if (channels.length === 0) {
    throw AppError.validation("No Buffer channels are connected.");
  }

  return {
    channels: channels.map((channel) => ({
      id: channel.id,
      service: channel.service,
      name: channel.name,
    })),
  };
}

export async function startOnModelGenerationForAgent(
  actor: Actor,
  input: {
    modelId: string;
    topItemId?: string;
    bottomItemId?: string;
    backgroundId?: string;
  },
  session?: SellerAgentSession,
) {
  if (session?.activeJobId) {
    const existing = await getGenerationStatusForAgent(
      actor,
      session.activeJobId,
    );
    if (existing.status === "pending" || existing.status === "processing") {
      return {
        jobId: existing.jobId,
        status: existing.status,
      };
    }
  }
  if (!isOnModelPresetModelId(input.modelId)) {
    throw AppError.validation(`Unknown modelId: ${input.modelId}`);
  }

  const model = getModelById(input.modelId);
  if (!model) {
    throw AppError.validation(`Unknown modelId: ${input.modelId}`);
  }

  if (!input.topItemId && !input.bottomItemId) {
    throw AppError.validation(
      "Provide at least one of topItemId or bottomItemId.",
    );
  }

  let topFrontUrl: string | undefined;
  if (input.topItemId) {
    const top = await getCatalogItemForActor(actor, input.topItemId);
    if (top.type === "bottom") {
      throw AppError.validation(`${top.name} is a bottom, not a top.`);
    }
    topFrontUrl = top.imageUrl;
  }

  let bottomFrontUrl: string | undefined;
  if (input.bottomItemId) {
    const bottom = await getCatalogItemForActor(actor, input.bottomItemId);
    if (bottom.type !== "bottom") {
      throw AppError.validation(
        `${bottom.name} is a ${bottom.type}, not a bottom.`,
      );
    }
    bottomFrontUrl = bottom.imageUrl;
  }

  const backgroundId = input.backgroundId?.trim() || DEFAULT_ON_MODEL_BACKGROUND_PRESET;
  const backgroundPreset = isStudioBackgroundPresetId(backgroundId)
    ? backgroundId
    : undefined;
  const backgroundSceneId = isOnModelBackgroundSceneId(backgroundId)
    ? backgroundId
    : undefined;

  if (!backgroundPreset && !backgroundSceneId) {
    throw AppError.validation(`Unknown backgroundId: ${backgroundId}`);
  }

  const generation = await createOnModelGenerationForActor(
    actor,
    {
      modelSource: "preset",
      modelRef: model.id,
      modelImageUrl: model.imageUrl,
      topFrontUrl,
      bottomFrontUrl,
      projectName: ON_MODEL_SESSION_TITLE,
      outputChoice: "front",
      backgroundPreset,
      backgroundSceneId,
    },
    randomUUID(),
  );

  return {
    jobId: generation.id,
    status: generation.status,
  };
}

export async function getGenerationStatusForAgent(actor: Actor, jobId: string) {
  const generation = await getOnModelGenerationForActor(actor, jobId);
  const view = toOnModelGenerationView(generation);
  return {
    jobId: view.id,
    status: view.status,
    outputUrl: view.outputUrl,
    error: view.error,
  };
}

async function listPublicCompletedOnModelJobIds(actor: Actor) {
  const generations = await listCompletedOnModelGenerationsForUser(actor.userId, {
    limit: 20,
  });

  return generations
    .filter(
      (generation) =>
        generation.output_url && isPublicImageUrl(generation.output_url),
    )
    .map((generation) => generation.id);
}

async function requirePublicCompletedOnModelOutput(actor: Actor, jobId: string) {
  const generation = await getOnModelGenerationForActor(actor, jobId);
  const view = toOnModelGenerationView(generation);

  if (view.status !== "completed" || !view.outputUrl) {
    throw AppError.validation(
      `Job is ${view.status}. Poll until completed before using the image.`,
    );
  }

  if (!isPublicImageUrl(view.outputUrl)) {
    const liveJobIds = await listPublicCompletedOnModelJobIds(actor);
    const hint =
      liveJobIds.length > 0
        ? ` Use a completed live On-Model job instead: ${liveJobIds.join(", ")}.`
        : " No completed live On-Model image is available yet.";
    throw AppError.validation(
      `This On-Model image is not a public HTTPS URL.${hint}`,
    );
  }

  return view;
}

function captionInstructionsForSeller(
  base: string,
  sellerRequest: string | null | undefined,
) {
  const request = sellerRequest?.trim() ?? "";
  if (!request) {
    return base;
  }

  const extra = `Seller request: ${request}`;
  const combined = `${base}\n\n${extra}`;
  return combined.length <= 500 ? combined : combined.slice(0, 500);
}

export async function generateCaptionForAgent(
  actor: Actor,
  jobId: string,
  sellerRequest?: string | null,
) {
  const view = await requirePublicCompletedOnModelOutput(actor, jobId);
  const finishedLook = await getFinishedLookForJob(actor, jobId);
  if (!finishedLook) {
    throw AppError.validation(
      "The finished look is not ready for a caption yet.",
    );
  }

  const garmentNames = finishedLookGarmentNames(finishedLook);
  const result = await generateCaptionForActor(
    actor,
    {
      imageUrls: [finishedLook.image.frontUrl],
      instructions: captionInstructionsForSeller(
        finishedLookCaptionInstructions(finishedLook),
        sellerRequest,
      ),
      selectedProducts: garmentNames.join(", "),
    },
    randomUUID(),
  );

  return {
    jobId: view.id,
    caption: result.caption,
    imageUrl: finishedLook.image.frontUrl,
    sharedAcrossChannels: true,
  };
}

export async function preparePostDraftForAgent(
  actor: Actor,
  session: SellerAgentSession,
  input: {
    jobId: string;
    channelIds: string[];
    caption: string;
    when: "now" | "schedule";
  },
) {
  const view = await requirePublicCompletedOnModelOutput(actor, input.jobId);
  const caption = input.caption.trim();
  if (!caption) {
    throw AppError.validation("caption is required.");
  }
  if (input.channelIds.length === 0) {
    throw AppError.validation("Select at least one channel.");
  }

  const connected = await hasBufferConnectionForActor(actor);
  if (!connected) {
    throw AppError.validation("Connect Buffer before preparing a draft.");
  }

  const channels = await listBufferChannelsForActor(actor);
  const channelById = new Map(channels.map((channel) => [channel.id, channel]));
  for (const channelId of input.channelIds) {
    if (!channelById.has(channelId)) {
      throw AppError.validation(`Unknown channelId: ${channelId}`);
    }
  }

  const channelPayload = Object.fromEntries(
    input.channelIds.map((channelId) => [
      channelId,
      {
        imageUrls: [view.outputUrl!],
        caption,
        format: "post" as const,
        music: false,
        firstComment: "",
        collaborators: "",
        mode: input.when,
        scheduledAt: "",
      },
    ]),
  );

  const draft = await savePrepareContentDraftForActor(actor, {
    selectedChannelIds: input.channelIds,
    editSeparately: false,
    channels: channelPayload,
  });

  session.draftId = draft.id;
  session.draft = draft;

  return {
    status: "waiting_for_approval" as const,
    draftId: draft.id,
    when: input.when,
    note: "Draft is waiting for seller approval. Nothing was posted.",
  };
}

export async function readAgentDraft(actor: Actor, draftId: string) {
  return readPrepareContentDraftForActor(actor, draftId);
}
