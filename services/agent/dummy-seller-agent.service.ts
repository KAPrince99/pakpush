import "server-only";

import {
  AGENT_PUSH_DUMMY_CAPTION,
  AGENT_PUSH_DUMMY_CHANNELS,
  AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL,
  AGENT_PUSH_DUMMY_LOOK_URL,
  AGENT_PUSH_DUMMY_TIMING,
  agentPushDummyWaitMs,
} from "@/lib/agent/push-dummy-mode";
import { CHECKING_IMAGE_STATUS_ID } from "@/lib/agent/tool-cards";
import { AppError } from "@/lib/errors";
import type {
  AgentChatRunResult,
  AgentToolPart,
} from "@/schemas/agent/agent-chat.schema";
import type { Actor } from "@/services/actors";
import {
  scheduleDummyPushOnModelJob,
  startDummyPushOnModelJob,
} from "@/services/agent/dummy-push-on-model-job.service";
import { AGENT_ACTIVITY } from "@/services/agent/seller-agent-activity";
import { SELLER_AGENT_REPLIES } from "@/services/agent/seller-agent-replies";
import type { SellerAgentToolHooks } from "@/services/agent/seller-agent-tools";
import { savePrepareContentDraftForActor } from "@/services/buffer";

export const DUMMY_PUSH_SEND_REPLY = SELLER_AGENT_REPLIES.onModelProcessing;
export const DUMMY_PUSH_CONTINUE_REPLY = SELLER_AGENT_REPLIES.draftReady;

const DUMMY_CATALOG_FIND = {
  input: { name: "linen shirt" },
  output: {
    outcome: "found" as const,
    query: "linen shirt",
    match: {
      id: "cat_linen_shirt",
      name: "Linen shirt",
      type: "top",
    },
    options: [],
  },
};

const DUMMY_MODEL_FIND = {
  input: { name: "Amani" },
  output: {
    outcome: "found" as const,
    query: "Amani",
    match: { id: "amani", name: "Amani" },
    options: [],
  },
};

async function waitForDummyPush(ms: number) {
  const waitMs = agentPushDummyWaitMs(ms);
  if (waitMs <= 0) {
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, waitMs));
}

async function emitActivity(
  hooks: SellerAgentToolHooks | undefined,
  text: string,
) {
  await hooks?.onActivity?.(text);
}

async function emitTool(
  hooks: SellerAgentToolHooks | undefined,
  part: AgentToolPart,
) {
  await hooks?.onTool?.(part);
}

async function runDummyTool(
  hooks: SellerAgentToolHooks | undefined,
  part: Omit<AgentToolPart, "type" | "status">,
  waitMs: number,
  startLines: string[],
  endLines: string[],
  output: unknown,
) {
  await emitTool(hooks, {
    type: "tool",
    ...part,
    status: "running",
  });
  for (const line of startLines) {
    await emitActivity(hooks, line);
  }
  await waitForDummyPush(waitMs);
  await emitTool(hooks, {
    type: "tool",
    ...part,
    status: "ok",
    output,
  });
  for (const line of endLines) {
    await emitActivity(hooks, line);
  }
}

export async function saveDummyPushDraftForActor(actor: Actor) {
  const channelPayload = Object.fromEntries(
    AGENT_PUSH_DUMMY_CHANNELS.map((channel) => [
      channel.id,
      {
        imageUrls: [AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL],
        caption: AGENT_PUSH_DUMMY_CAPTION,
        format: "post" as const,
        music: false,
        firstComment: "",
        collaborators: "",
        mode: "now" as const,
        scheduledAt: "",
      },
    ]),
  );

  return savePrepareContentDraftForActor(actor, {
    selectedChannelIds: AGENT_PUSH_DUMMY_CHANNELS.map((channel) => channel.id),
    editSeparately: false,
    channels: channelPayload,
  });
}

export async function runDummySellerAgentSend(
  actor: Actor,
  hooks?: SellerAgentToolHooks,
): Promise<AgentChatRunResult> {
  if (actor.kind !== "agent") {
    throw AppError.forbidden("This action is only available to the agent.");
  }

  await runDummyTool(
    hooks,
    {
      id: "dummy-find-catalog",
      name: "find_catalog_items",
      input: DUMMY_CATALOG_FIND.input,
    },
    AGENT_PUSH_DUMMY_TIMING.catalogMs,
    ["Looking for linen shirt"],
    ["Linen shirt selected"],
    DUMMY_CATALOG_FIND.output,
  );

  await runDummyTool(
    hooks,
    {
      id: "dummy-find-model",
      name: "find_model",
      input: DUMMY_MODEL_FIND.input,
    },
    AGENT_PUSH_DUMMY_TIMING.modelsMs,
    ["Looking for Amani"],
    ["Amani selected"],
    DUMMY_MODEL_FIND.output,
  );

  await emitTool(hooks, {
    type: "tool",
    id: "dummy-start-on-model",
    name: "start_on_model_generation",
    status: "running",
    input: {
      modelId: "amani",
      topItemId: "cat_linen_shirt",
    },
  });
  const job = await startDummyPushOnModelJob(actor);
  await hooks?.onJob?.(job.jobId);
  await emitActivity(hooks, AGENT_ACTIVITY.creatingOnModel);
  await emitTool(hooks, {
    type: "tool",
    id: "dummy-start-on-model",
    name: "start_on_model_generation",
    status: "ok",
    input: {
      modelId: "amani",
      topItemId: "cat_linen_shirt",
    },
    output: { jobId: job.jobId, status: job.status },
  });
  await emitTool(hooks, {
    type: "tool",
    id: CHECKING_IMAGE_STATUS_ID,
    name: "get_generation_status",
    status: "running",
    input: { jobId: job.jobId },
    output: { jobId: job.jobId, status: "processing" },
  });
  scheduleDummyPushOnModelJob(job.jobId);

  return {
    reply: DUMMY_PUSH_SEND_REPLY,
    draftId: null,
    draft: null,
  };
}

export async function runDummySellerAgentContinue(
  actor: Actor,
  hooks?: SellerAgentToolHooks,
): Promise<AgentChatRunResult> {
  if (actor.kind !== "agent") {
    throw AppError.forbidden("This action is only available to the agent.");
  }

  await waitForDummyPush(AGENT_PUSH_DUMMY_TIMING.createdMs);
  await emitTool(hooks, {
    type: "tool",
    id: CHECKING_IMAGE_STATUS_ID,
    name: "get_generation_status",
    status: "ok",
    output: {
      status: "completed",
      outputUrl: AGENT_PUSH_DUMMY_LOOK_URL,
    },
  });
  await emitActivity(hooks, AGENT_ACTIVITY.onModelCreated);

  await runDummyTool(
    hooks,
    { id: "dummy-generate-caption", name: "generate_caption", input: {} },
    AGENT_PUSH_DUMMY_TIMING.captionMs,
    [AGENT_ACTIVITY.writingCaption],
    [AGENT_ACTIVITY.captionWritten],
    { caption: AGENT_PUSH_DUMMY_CAPTION, sharedAcrossChannels: true },
  );

  await emitTool(hooks, {
    type: "tool",
    id: "dummy-prepare-draft",
    name: "prepare_post_draft",
    status: "running",
    input: { caption: AGENT_PUSH_DUMMY_CAPTION },
  });
  await emitActivity(hooks, AGENT_ACTIVITY.preparingDraft);
  await waitForDummyPush(AGENT_PUSH_DUMMY_TIMING.draftMs);
  const draft = await saveDummyPushDraftForActor(actor);
  await emitTool(hooks, {
    type: "tool",
    id: "dummy-prepare-draft",
    name: "prepare_post_draft",
    status: "ok",
    input: { caption: AGENT_PUSH_DUMMY_CAPTION },
    output: {
      status: "waiting_for_approval",
      draftId: draft.id,
    },
  });

  return {
    reply: DUMMY_PUSH_CONTINUE_REPLY,
    draftId: draft.id,
    draft,
  };
}
