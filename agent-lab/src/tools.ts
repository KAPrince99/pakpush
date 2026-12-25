import { randomUUID } from "node:crypto";
import { findByName } from "./find-by-name.js";
import {
  BACKGROUNDS,
  CATALOG_ITEMS,
  CHANNELS,
  MOCK_OUTPUT_URL,
  MODELS,
  type MockJob,
} from "./mock-data.js";

export type ToolResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string };

const jobs = new Map<string, MockJob>();

export const TOOL_DEFINITIONS = [
  {
    name: "find_catalog_items",
    description:
      "Find one garment in the seller's catalog by the words the seller used. Call once per garment, and only when the seller named a garment. outcome is found (match has the real id), ambiguous, or not_found. Options have no id. Leave name out only when the seller asks what is in the catalog.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "The garment in the seller's own words, for example linen shirt.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "find_model",
    description:
      "Find one On-Model preset model by name, for example Amani. Call only when the seller named a model. outcome is found (match has the real id and name), ambiguous, or not_found. Leave name out only when the seller asks which models exist.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "The model name the seller used, for example Amani.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "find_background",
    description:
      "Find one On-Model background by name. Call only when the seller named a background. If they did not, skip this tool and leave backgroundId out of start_on_model_generation. outcome is found, ambiguous, or not_found.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "The background the seller named, for example ivory.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_channels",
    description:
      "List the seller's connected social channels. Each channel has id, service (for example instagram or facebook), and name. Use these channel IDs when preparing a post draft. Never invent channel IDs.",
    input_schema: {
      type: "object" as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "start_on_model_generation",
    description:
      "Start an On-Model job that dresses a model in catalog garments. Requires modelId from find_model and at least one of topItemId or bottomItemId from find_catalog_items. Pass backgroundId from find_background only when the seller named a background. Returns a jobId. The job is not finished yet; poll get_generation_status. This mock uses a pre-generated image and does not call the real image model.",
    input_schema: {
      type: "object" as const,
      properties: {
        modelId: {
          type: "string",
          description: "Preset model id, for example amani.",
        },
        topItemId: {
          type: "string",
          description: "Catalog item id whose type is top or product.",
        },
        bottomItemId: {
          type: "string",
          description: "Catalog item id whose type is bottom.",
        },
        backgroundId: {
          type: "string",
          description:
            "Background id from find_background. Leave out when the seller named no background.",
        },
      },
      required: ["modelId"],
      additionalProperties: false,
    },
  },
  {
    name: "get_generation_status",
    description:
      "Check an On-Model job. Status is pending, processing, completed, or failed. When completed, outputUrl is the generated image. Poll until completed or failed before writing a caption.",
    input_schema: {
      type: "object" as const,
      properties: {
        jobId: { type: "string", description: "Job id from start_on_model_generation." },
      },
      required: ["jobId"],
      additionalProperties: false,
    },
  },
  {
    name: "generate_caption",
    description:
      "Write one shared selling caption for a completed On-Model job. The same caption is used on every selected channel. Call only after get_generation_status returns completed. Do not invent prices, materials, or discounts.",
    input_schema: {
      type: "object" as const,
      properties: {
        jobId: { type: "string", description: "Completed On-Model job id." },
      },
      required: ["jobId"],
      additionalProperties: false,
    },
  },
  {
    name: "prepare_post_draft",
    description:
      "Prepare a post draft for seller approval. Stores the generated image, one shared caption on every selected channel, and timing. Returns status waiting_for_approval. This tool never posts to Buffer or any social network. The seller must approve in the push sheet.",
    input_schema: {
      type: "object" as const,
      properties: {
        jobId: { type: "string", description: "Completed On-Model job id." },
        channelIds: {
          type: "array",
          items: { type: "string" },
          description: "Connected channel ids from list_channels.",
        },
        caption: {
          type: "string",
          description: "The single shared caption for all selected channels.",
        },
        when: {
          type: "string",
          enum: ["now", "schedule"],
          description: "Seller intent. The draft still waits for approval either way.",
        },
      },
      required: ["jobId", "channelIds", "caption", "when"],
      additionalProperties: false,
    },
  },
];

function asRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {};
  }
  return input as Record<string, unknown>;
}

function readString(input: Record<string, unknown>, key: string): string | undefined {
  const value = input[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function failIfRequested(toolName: string): ToolResult | null {
  if (process.env.AGENT_LAB_FAIL_TOOL === toolName) {
    return {
      ok: false,
      error: `${toolName} failed on purpose for lab testing.`,
    };
  }
  return null;
}

function getCatalogItem(id: string) {
  return CATALOG_ITEMS.find((item) => item.id === id);
}

function garmentNames(job: MockJob): string {
  const names = [job.topItemId, job.bottomItemId]
    .map((id) => (id ? getCatalogItem(id)?.name : undefined))
    .filter((name): name is string => Boolean(name));
  return names.join(" and ") || "this look";
}

export function executeTool(name: string, rawInput: unknown): ToolResult {
  const forced = failIfRequested(name);
  if (forced) {
    return forced;
  }

  const input = asRecord(rawInput);

  switch (name) {
    case "find_catalog_items":
      return {
        ok: true,
        data: findByName({
          entries: CATALOG_ITEMS,
          name: readString(input, "name"),
          toOption: (item) => ({ name: item.name, type: item.type }),
          kindWords: [
            "bottom",
            "clothe",
            "clothing",
            "garment",
            "item",
            "outfit",
            "top",
          ],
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
        }),
      };

    case "find_model":
      return {
        ok: true,
        data: findByName({
          entries: MODELS,
          name: readString(input, "name"),
          toOption: (model) => ({ name: model.name }),
          kindWords: ["model"],
        }),
      };

    case "find_background":
      return {
        ok: true,
        data: findByName({
          entries: BACKGROUNDS.map((background) => ({
            id: background.id,
            name: background.label,
            kind: background.kind,
          })),
          name: readString(input, "name"),
          toOption: (background) => ({ name: background.name }),
          kindWords: ["backdrop", "background", "scene"],
        }),
      };

    case "list_channels":
      return { ok: true, data: { channels: CHANNELS } };

    case "start_on_model_generation": {
      const modelId = readString(input, "modelId");
      const topItemId = readString(input, "topItemId");
      const bottomItemId = readString(input, "bottomItemId");
      const backgroundId = readString(input, "backgroundId") ?? "ivory";

      if (!modelId) {
        return { ok: false, error: "modelId is required." };
      }
      if (!MODELS.some((model) => model.id === modelId)) {
        return { ok: false, error: `Unknown modelId: ${modelId}` };
      }
      if (!topItemId && !bottomItemId) {
        return {
          ok: false,
          error: "Provide at least one of topItemId or bottomItemId.",
        };
      }
      if (topItemId) {
        const top = getCatalogItem(topItemId);
        if (!top) {
          return { ok: false, error: `Unknown topItemId: ${topItemId}` };
        }
        if (top.type === "bottom") {
          return { ok: false, error: `${top.name} is a bottom, not a top.` };
        }
      }
      if (bottomItemId) {
        const bottom = getCatalogItem(bottomItemId);
        if (!bottom) {
          return { ok: false, error: `Unknown bottomItemId: ${bottomItemId}` };
        }
        if (bottom.type !== "bottom") {
          return {
            ok: false,
            error: `${bottom.name} is a ${bottom.type}, not a bottom.`,
          };
        }
      }
      if (!BACKGROUNDS.some((background) => background.id === backgroundId)) {
        return { ok: false, error: `Unknown backgroundId: ${backgroundId}` };
      }

      const job: MockJob = {
        id: `job_${randomUUID()}`,
        status: "pending",
        polls: 0,
        modelId,
        topItemId: topItemId ?? null,
        bottomItemId: bottomItemId ?? null,
        backgroundId,
        outputUrl: null,
        error: null,
      };
      jobs.set(job.id, job);

      return {
        ok: true,
        data: {
          jobId: job.id,
          status: job.status,
          note: "Mock job created. Poll get_generation_status. A pre-generated image is used; no live image model is called.",
        },
      };
    }

    case "get_generation_status": {
      const jobId = readString(input, "jobId");
      if (!jobId) {
        return { ok: false, error: "jobId is required." };
      }
      const job = jobs.get(jobId);
      if (!job) {
        return { ok: false, error: `Unknown jobId: ${jobId}` };
      }

      job.polls += 1;
      if (process.env.AGENT_LAB_FAIL_JOB === "1") {
        job.status = "failed";
        job.error = "Mock generation failed on purpose for lab testing.";
        job.outputUrl = null;
      } else if (job.polls === 1) {
        job.status = "processing";
      } else {
        job.status = "completed";
        job.outputUrl = MOCK_OUTPUT_URL;
        job.error = null;
      }

      return {
        ok: true,
        data: {
          jobId: job.id,
          status: job.status,
          outputUrl: job.outputUrl,
          error: job.error,
        },
      };
    }

    case "generate_caption": {
      const jobId = readString(input, "jobId");
      if (!jobId) {
        return { ok: false, error: "jobId is required." };
      }
      const job = jobs.get(jobId);
      if (!job) {
        return { ok: false, error: `Unknown jobId: ${jobId}` };
      }
      if (job.status !== "completed" || !job.outputUrl) {
        return {
          ok: false,
          error: `Job is ${job.status}. Poll until completed before generating a caption.`,
        };
      }

      const model = MODELS.find((entry) => entry.id === job.modelId);
      const caption = `Meet ${garmentNames(job)} on ${model?.name ?? "the model"}. A clean look ready for the feed.`;

      return {
        ok: true,
        data: {
          jobId: job.id,
          caption,
          sharedAcrossChannels: true,
        },
      };
    }

    case "prepare_post_draft": {
      const jobId = readString(input, "jobId");
      const caption = readString(input, "caption");
      const when = readString(input, "when");
      const channelIds = Array.isArray(input.channelIds)
        ? input.channelIds.filter((id): id is string => typeof id === "string")
        : [];

      if (!jobId) {
        return { ok: false, error: "jobId is required." };
      }
      const job = jobs.get(jobId);
      if (!job) {
        return { ok: false, error: `Unknown jobId: ${jobId}` };
      }
      if (job.status !== "completed" || !job.outputUrl) {
        return {
          ok: false,
          error: `Job is ${job.status}. Finish generation before preparing a draft.`,
        };
      }
      if (!caption) {
        return { ok: false, error: "caption is required." };
      }
      if (when !== "now" && when !== "schedule") {
        return { ok: false, error: "when must be now or schedule." };
      }
      if (channelIds.length === 0) {
        return { ok: false, error: "Select at least one channel." };
      }

      const channels = channelIds.map((channelId) => {
        const channel = CHANNELS.find((entry) => entry.id === channelId);
        if (!channel) {
          return null;
        }
        return {
          channelId: channel.id,
          service: channel.service,
          name: channel.name,
          caption,
          imageUrl: job.outputUrl,
        };
      });

      if (channels.some((channel) => channel == null)) {
        return { ok: false, error: "One or more channelIds are unknown." };
      }

      return {
        ok: true,
        data: {
          status: "waiting_for_approval",
          draftId: `draft_${randomUUID()}`,
          when,
          preview: {
            imageUrl: job.outputUrl,
            caption,
            channels,
          },
          note: "Draft is waiting for seller approval. Nothing was posted.",
        },
      };
    }

    default:
      return { ok: false, error: `Unknown tool: ${name}` };
  }
}
