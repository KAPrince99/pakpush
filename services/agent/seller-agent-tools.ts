import "server-only";

import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { AppError, toSafeError } from "@/lib/errors";
import type { AgentToolName } from "@/lib/agent/tool-cards";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import type { Actor } from "@/services/actors";
import {
  findBackgroundForAgent,
  findCatalogItemsForAgent,
  findModelForAgent,
  generateCaptionForAgent,
  getGenerationStatusForAgent,
  listChannelsForAgent,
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
  onTool?: (part: AgentToolPart) => Promise<void> | void;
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

function parseToolOutput(resultJson: string) {
  try {
    const parsed = JSON.parse(resultJson) as {
      ok?: boolean;
      data?: unknown;
    };
    return parsed.ok ? parsed.data : parsed;
  } catch {
    return resultJson;
  }
}

async function emitTool(
  hooks: SellerAgentToolHooks | undefined,
  part: AgentToolPart,
) {
  await hooks?.onTool?.(part);
}

async function runAgentToolWithActivity(
  toolName: AgentToolName,
  input: unknown,
  work: () => Promise<unknown> | unknown,
  hooks?: SellerAgentToolHooks,
) {
  const id = randomUUID();
  await emitTool(hooks, {
    type: "tool",
    id,
    name: toolName,
    status: "running",
    input,
  });
  await emitActivity(hooks, activityLinesOnToolStart(toolName, input));
  try {
    const result = await runAgentTool(work);
    await emitTool(hooks, {
      type: "tool",
      id,
      name: toolName,
      status: "ok",
      input,
      output: parseToolOutput(result),
    });
    await emitActivity(hooks, activityLinesOnToolEnd(toolName, result));
    return result;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The tool could not finish.";
    await emitTool(hooks, {
      type: "tool",
      id,
      name: toolName,
      status: "error",
      input,
      output: { error: message },
    });
    throw error;
  }
}

export function createSellerAgentTools(
  actor: Actor,
  session: SellerAgentSession,
  hooks?: SellerAgentToolHooks,
) {
  return [
    betaZodTool({
      name: "find_catalog_items",
      description:
        "Find one garment in the seller's catalog by the words the seller used, for example \"red top\". Call once per garment, and only when the seller named a garment. outcome is found (match has the real id, name, type, and imageUrl), ambiguous (options are the garments that fit), or not_found (options are what the catalog has). Options have no id: ask the seller, then call again with the exact name they pick. Leave name out only when the seller asks what is in the catalog.",
      inputSchema: z.object({
        name: z
          .string()
          .optional()
          .describe("The garment in the seller's own words, for example red top."),
      }),
      run: async (input) =>
        runAgentToolWithActivity(
          "find_catalog_items",
          input,
          () => findCatalogItemsForAgent(actor, input),
          hooks,
        ),
    }),
    betaZodTool({
      name: "find_model",
      description:
        "Find one On-Model preset model by name, for example Amani. Call only when the seller named a model. outcome is found (match has the real id and name), ambiguous, or not_found (options are the available names, without ids). Leave name out only when the seller asks which models exist.",
      inputSchema: z.object({
        name: z
          .string()
          .optional()
          .describe("The model name the seller used, for example Amani."),
      }),
      run: async (input) =>
        runAgentToolWithActivity(
          "find_model",
          input,
          () => findModelForAgent(actor, input),
          hooks,
        ),
    }),
    betaZodTool({
      name: "find_background",
      description:
        "Find one On-Model background by name, for example yellow hallway. Call only when the seller named a background. If they did not, skip this tool and leave backgroundId out of start_on_model_generation. outcome is found (match has the real id, name, and kind), ambiguous, or not_found (options are the available names, without ids). Leave name out only when the seller asks which backgrounds exist.",
      inputSchema: z.object({
        name: z
          .string()
          .optional()
          .describe("The background the seller named, for example yellow hallway."),
      }),
      run: async (input) =>
        runAgentToolWithActivity(
          "find_background",
          input,
          () => findBackgroundForAgent(actor, input),
          hooks,
        ),
    }),
    betaZodTool({
      name: "list_channels",
      description:
        "List the seller's connected social channels. Each channel has id, service (for example instagram or facebook), and name. Use these channel IDs when preparing a post draft. Never invent channel IDs.",
      inputSchema: z.object({}),
      run: async (input) =>
        runAgentToolWithActivity(
          "list_channels",
          input,
          () => listChannelsForAgent(actor),
          hooks,
        ),
    }),
    betaZodTool({
      name: "start_on_model_generation",
      description:
        "Start an On-Model job that dresses a model in catalog garments. Requires modelId from find_model and at least one of topItemId or bottomItemId from find_catalog_items. Pass backgroundId from find_background only when the seller named a background. Returns a jobId. If this chat already has a pending or processing job, reuse that jobId. If the stored job failed or the seller asks for a new look after a completed job, start a new job. If the job is still processing, tell the seller and stop. The chat keeps waiting.",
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
          .describe(
            "Background id from find_background. Leave out when the seller named no background.",
          ),
      }),
      run: async (input) => {
        const result = await runAgentToolWithActivity(
          "start_on_model_generation",
          input,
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
        "Check an On-Model job. Status is pending, processing, completed, or failed. When completed, outputUrl is the generated image. The chat UI owns waiting. You may check status, but if it is still pending or processing, tell the seller the image is being created and stop. If the job failed, start a new job for a new look request.",
      inputSchema: z.object({
        jobId: z.string().uuid().describe("Job id from start_on_model_generation."),
      }),
      run: async (input) =>
        runAgentToolWithActivity(
          "get_generation_status",
          input,
          () => getGenerationStatusForAgent(actor, input.jobId),
          hooks,
        ),
    }),
    betaZodTool({
      name: "generate_caption",
      description:
        "Write one selling caption for a completed On-Model job with a public HTTPS image. A caption request is a posting request. Call only when the seller asks for a caption, a post, or a draft, using this chat's finished job. After this tool succeeds, stop. Do not list channels and do not prepare a draft. Do not invent prices, materials, or discounts.",
      inputSchema: z.object({
        jobId: z.string().uuid().describe("Completed On-Model job id."),
      }),
      run: async (input) =>
        runAgentToolWithActivity(
          "generate_caption",
          input,
          async () => {
            const result = await generateCaptionForAgent(
              actor,
              input.jobId,
              session.sellerCaptionRequest,
            );
            session.captionWrittenThisTurn = true;
            return result;
          },
          hooks,
        ),
    }),
    betaZodTool({
      name: "prepare_post_draft",
      description:
        "Prepare a post draft for seller approval. Do not call this on a caption, post, or draft request. Those requests use generate_caption and stop. This tool never posts to Buffer or any social network.",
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
          input,
          () => {
            if (session.captionWrittenThisTurn) {
              throw new AppError(
                "The caption is ready. The seller opens the push sheet from the chat.",
              );
            }
            return preparePostDraftForAgent(actor, session, input);
          },
          hooks,
        ),
    }),
  ];
}
