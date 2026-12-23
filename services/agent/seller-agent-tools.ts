import "server-only";

import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AppError, toSafeError } from "@/lib/errors";
import type { Actor } from "@/services/actors";
import {
  generateCaptionForAgent,
  getGenerationStatusForAgent,
  listCatalogItemsForAgent,
  listChannelsForAgent,
  listModelsAndBackgroundsForAgent,
  preparePostDraftForAgent,
  startOnModelGenerationForAgent,
  type SellerAgentSession,
} from "@/services/agent/on-model-agent.service";
import {
  activityLinesOnToolEnd,
  activityLinesOnToolStart,
} from "@/services/agent/seller-agent-activity";

export type SellerAgentToolHooks = {
  onActivity?: (text: string) => Promise<void> | void;
  onJob?: (jobId: string) => Promise<void> | void;
};

async function runAgentTool(work: () => Promise<unknown> | unknown) {
  try {
    const data = await work();
    return JSON.stringify({ ok: true, data });
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : error instanceof Error
          ? error.message
          : toSafeError(error).message;
    throw new Error(message);
  }
}

async function emitActivity(
  hooks: SellerAgentToolHooks | undefined,
  lines: string[],
) {
  if (!hooks?.onActivity) {
    return;
  }

  for (const line of lines) {
    await hooks.onActivity(line);
  }
}

async function runAgentToolWithActivity(
  toolName: string,
  work: () => Promise<unknown> | unknown,
  hooks?: SellerAgentToolHooks,
) {
  await emitActivity(hooks, activityLinesOnToolStart(toolName));
  const result = await runAgentTool(work);
  await emitActivity(hooks, activityLinesOnToolEnd(toolName, result));
  return result;
}

export function createSellerAgentTools(
  actor: Actor,
  session: SellerAgentSession,
  hooks?: SellerAgentToolHooks,
) {
  return [
    betaZodTool({
      name: "list_catalog_items",
      description:
        "List the seller's uploaded catalog items. Each item has id, name, type (top, bottom, or product), and imageUrl. Call this before starting On-Model generation. Never invent item IDs.",
      inputSchema: z.object({}),
      run: async () =>
        runAgentToolWithActivity(
          "list_catalog_items",
          () => listCatalogItemsForAgent(actor),
          hooks,
        ),
    }),
    betaZodTool({
      name: "list_models_and_backgrounds",
      description:
        "List On-Model preset models and backgrounds. Models have id and name. Backgrounds have id, label, and kind (preset or scene). Use only these IDs. Default background is ivory if the seller does not choose one.",
      inputSchema: z.object({}),
      run: async () =>
        runAgentToolWithActivity(
          "list_models_and_backgrounds",
          () => listModelsAndBackgroundsForAgent(actor),
          hooks,
        ),
    }),
    betaZodTool({
      name: "list_channels",
      description:
        "List the seller's connected social channels. Each channel has id, service (for example instagram or facebook), and name. Use these channel IDs when preparing a post draft. Never invent channel IDs.",
      inputSchema: z.object({}),
      run: async () =>
        runAgentToolWithActivity(
          "list_channels",
          () => listChannelsForAgent(actor),
          hooks,
        ),
    }),
    betaZodTool({
      name: "start_on_model_generation",
      description:
        "Start an On-Model job that dresses a model in catalog garments. Requires modelId from list_models_and_backgrounds, at least one of topItemId or bottomItemId from list_catalog_items, and optional backgroundId. Returns a jobId. If this chat already has a pending or processing job, reuse that jobId. Do not start a second job for the same look. If the job is still processing, tell the seller and stop. The chat keeps waiting.",
      inputSchema: z.object({
        modelId: z.string().min(1).describe("Preset model id, for example amani."),
        topItemId: z
          .string()
          .min(1)
          .optional()
          .describe("Catalog item id whose type is top or product."),
        bottomItemId: z
          .string()
          .min(1)
          .optional()
          .describe("Catalog item id whose type is bottom."),
        backgroundId: z
          .string()
          .min(1)
          .optional()
          .describe("Background preset or scene id. Defaults to ivory."),
      }),
      run: async (input) => {
        const result = await runAgentToolWithActivity(
          "start_on_model_generation",
          () => startOnModelGenerationForAgent(actor, input, session),
          hooks,
        );
        try {
          const parsed = JSON.parse(result) as {
            ok?: boolean;
            data?: { jobId?: string };
          };
          if (parsed.ok && parsed.data?.jobId) {
            session.activeJobId = parsed.data.jobId;
            await hooks?.onJob?.(parsed.data.jobId);
          }
        } catch {
          // The tool result is still returned to Claude.
        }
        return result;
      },
    }),
    betaZodTool({
      name: "get_generation_status",
      description:
        "Check an On-Model job. Status is pending, processing, completed, or failed. When completed, outputUrl is the generated image. The chat UI owns waiting. You may check status, but if it is still pending or processing, tell the seller the image is being created and stop. Reuse the stored job ID. Do not start another job.",
      inputSchema: z.object({
        jobId: z.string().uuid().describe("Job id from start_on_model_generation."),
      }),
      run: async ({ jobId }) =>
        runAgentToolWithActivity(
          "get_generation_status",
          () => getGenerationStatusForAgent(actor, jobId),
          hooks,
        ),
    }),
    betaZodTool({
      name: "generate_caption",
      description:
        "Write one shared selling caption for a completed On-Model job with a public HTTPS image. The same caption is used on every selected channel. Call only after get_generation_status returns completed. Do not invent prices, materials, or discounts.",
      inputSchema: z.object({
        jobId: z.string().uuid().describe("Completed On-Model job id."),
      }),
      run: async ({ jobId }) =>
        runAgentToolWithActivity(
          "generate_caption",
          () => generateCaptionForAgent(actor, jobId),
          hooks,
        ),
    }),
    betaZodTool({
      name: "prepare_post_draft",
      description:
        "Prepare a post draft for seller approval. Stores the generated image, one shared caption on every selected channel, and timing. Returns status waiting_for_approval. This tool never posts to Buffer or any social network. The seller must approve in the push sheet.",
      inputSchema: z.object({
        jobId: z.string().uuid().describe("Completed On-Model job id."),
        channelIds: z
          .array(z.string().min(1))
          .min(1)
          .describe("Connected channel ids from list_channels."),
        caption: z
          .string()
          .min(1)
          .describe("The single shared caption for all selected channels."),
        when: z
          .enum(["now", "schedule"])
          .describe(
            "Seller intent. The draft still waits for approval either way.",
          ),
      }),
      run: async (input) =>
        runAgentToolWithActivity(
          "prepare_post_draft",
          () => preparePostDraftForAgent(actor, session, input),
          hooks,
        ),
    }),
  ];
}
