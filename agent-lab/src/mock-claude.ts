import { randomUUID } from "node:crypto";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { CATALOG_ITEMS, CHANNELS, MODELS } from "./mock-data.js";

type MockToolUse = {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
};

type MockText = {
  type: "text";
  text: string;
};

export type MockClaudeResponse = {
  id: string;
  stop_reason: "tool_use" | "end_turn";
  content: Array<MockToolUse | MockText>;
  usage: { input_tokens: number; output_tokens: number };
};

type ToolTurn = {
  name: string;
  input: Record<string, unknown>;
  result: { ok: boolean; data?: unknown; error?: string };
};

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function userText(messages: MessageParam[]): string {
  const first = messages.find((message) => message.role === "user");
  return typeof first?.content === "string" ? first.content : "";
}

function collectToolTurns(messages: MessageParam[]): ToolTurn[] {
  const pending = new Map<string, { name: string; input: Record<string, unknown> }>();
  const turns: ToolTurn[] = [];

  for (const message of messages) {
    if (!Array.isArray(message.content)) {
      continue;
    }

    for (const block of message.content) {
      if (!block || typeof block !== "object" || !("type" in block)) {
        continue;
      }

      if (block.type === "tool_use" && "id" in block && "name" in block) {
        pending.set(String(block.id), {
          name: String(block.name),
          input: asRecord("input" in block ? block.input : {}),
        });
      }

      if (block.type === "tool_result" && "tool_use_id" in block) {
        const call = pending.get(String(block.tool_use_id));
        if (!call) {
          continue;
        }
        let parsed: ToolTurn["result"] = { ok: false, error: "Unreadable tool result." };
        if ("content" in block && typeof block.content === "string") {
          try {
            parsed = JSON.parse(block.content) as ToolTurn["result"];
          } catch {
            parsed = { ok: false, error: block.content };
          }
        }
        turns.push({ ...call, result: parsed });
      }
    }
  }

  return turns;
}

function lastResult(turns: ToolTurn[], name: string) {
  return [...turns].reverse().find((turn) => turn.name === name);
}

function includesAny(text: string, words: string[]) {
  return words.some((word) => text.includes(word));
}

function matchCatalogItems(text: string) {
  return CATALOG_ITEMS.filter((item) => text.includes(item.name.toLowerCase()));
}

function matchModel(text: string) {
  return MODELS.find((model) => text.includes(model.name.toLowerCase()));
}

function matchChannels(text: string) {
  const matched = CHANNELS.filter(
    (channel) =>
      text.includes(channel.service) || text.includes(channel.name.toLowerCase()),
  );
  return matched.length > 0 ? matched : CHANNELS;
}

function wantsCatalogOnly(text: string) {
  return (
    includesAny(text, ["what clothes", "catalog", "what do i have"]) &&
    !includesAny(text, ["dress", "put", "caption", "post", "instagram", "facebook"])
  );
}

function wantsDraft(text: string) {
  return includesAny(text, [
    "caption",
    "post",
    "instagram",
    "facebook",
    "draft",
    "schedule",
  ]);
}

function toolUse(name: string, input: Record<string, unknown> = {}): MockToolUse {
  return {
    type: "tool_use",
    id: `toolu_mock_${randomUUID()}`,
    name,
    input,
  };
}

function reply(content: Array<MockToolUse | MockText>, stop: "tool_use" | "end_turn"): MockClaudeResponse {
  return {
    id: `msg_mock_${randomUUID()}`,
    stop_reason: stop,
    content,
    usage: { input_tokens: 0, output_tokens: 0 },
  };
}

function textReply(text: string): MockClaudeResponse {
  return reply([{ type: "text", text }], "end_turn");
}

export function createMockClaudeMessage(messages: MessageParam[]): MockClaudeResponse {
  const text = userText(messages).toLowerCase();
  const turns = collectToolTurns(messages);
  const catalogTurn = lastResult(turns, "list_catalog_items");
  const modelsTurn = lastResult(turns, "list_models_and_backgrounds");
  const channelsTurn = lastResult(turns, "list_channels");
  const startTurn = lastResult(turns, "start_on_model_generation");
  const statusTurn = lastResult(turns, "get_generation_status");
  const captionTurn = lastResult(turns, "generate_caption");
  const draftTurn = lastResult(turns, "prepare_post_draft");

  if (catalogTurn && !catalogTurn.result.ok) {
    return textReply(
      `I could not read the catalog: ${catalogTurn.result.error ?? "unknown error"}. I will not invent items.`,
    );
  }

  if (wantsCatalogOnly(text)) {
    if (!catalogTurn) {
      return reply([toolUse("list_catalog_items")], "tool_use");
    }
    const items = (asRecord(catalogTurn.result.data).items as Array<{ name: string; type: string }>) ?? [];
    const names = items.map((item) => `${item.name} (${item.type})`).join(", ");
    return textReply(`You have: ${names}.`);
  }

  if (!catalogTurn || !modelsTurn) {
    const calls = [];
    if (!catalogTurn) calls.push(toolUse("list_catalog_items"));
    if (!modelsTurn) calls.push(toolUse("list_models_and_backgrounds"));
    if (wantsDraft(text) && !channelsTurn) calls.push(toolUse("list_channels"));
    return reply(calls, "tool_use");
  }

  if (text.includes("red sequin cape")) {
    return textReply(
      "The red sequin cape is not in your catalog. I can use the linen shirt, black trousers, or denim jacket.",
    );
  }

  const garments = matchCatalogItems(text);
  const model = matchModel(text);
  const wantsGeneration = includesAny(text, [
    "dress",
    "put",
    "on-model",
    "on model",
    "generate",
    "caption",
    "post",
  ]);

  if (wantsGeneration && garments.length === 0) {
    return textReply(
      "Which catalog item should I use? I can see the linen shirt, black trousers, and denim jacket.",
    );
  }

  if (wantsGeneration && !model) {
    return textReply("Which model should I use? Amani, Sade, Ayo, Diego, Ren, or Iris.");
  }

  if (wantsGeneration && !startTurn) {
    const top = garments.find((item) => item.type === "top" || item.type === "product");
    const bottom = garments.find((item) => item.type === "bottom");
    const backgroundId = text.includes("yellow lamp")
      ? "yellow-lamp"
      : text.includes("white")
        ? "white"
        : "ivory";

    return reply(
      [
        toolUse("start_on_model_generation", {
          modelId: model?.id,
          ...(top ? { topItemId: top.id } : {}),
          ...(bottom ? { bottomItemId: bottom.id } : {}),
          backgroundId,
        }),
      ],
      "tool_use",
    );
  }

  if (startTurn && !startTurn.result.ok) {
    return textReply(`I could not start the job: ${startTurn.result.error ?? "unknown error"}.`);
  }

  const jobId =
    (startTurn && asRecord(startTurn.result.data).jobId) ||
    (statusTurn && asRecord(statusTurn.result.data).jobId);

  if (typeof jobId === "string") {
    const status = statusTurn ? String(asRecord(statusTurn.result.data).status ?? "") : "";
    if (!statusTurn || status === "pending" || status === "processing") {
      return reply([toolUse("get_generation_status", { jobId })], "tool_use");
    }
    if (status === "failed") {
      return textReply(
        `The generation failed: ${String(asRecord(statusTurn.result.data).error ?? "unknown error")}. I will not write a caption or draft.`,
      );
    }
  }

  if (typeof jobId === "string" && wantsDraft(text) && !captionTurn) {
    return reply([toolUse("generate_caption", { jobId })], "tool_use");
  }

  if (captionTurn && !captionTurn.result.ok) {
    return textReply(`I could not write a caption: ${captionTurn.result.error ?? "unknown error"}.`);
  }

  if (typeof jobId === "string" && wantsDraft(text) && captionTurn?.result.ok) {
    if (!channelsTurn) {
      return reply([toolUse("list_channels")], "tool_use");
    }
    if (!draftTurn) {
      const caption = String(asRecord(captionTurn.result.data).caption ?? "");
      const channelIds = matchChannels(text).map((channel) => channel.id);
      return reply(
        [
          toolUse("prepare_post_draft", {
            jobId,
            channelIds,
            caption,
            when: text.includes("schedule") ? "schedule" : "now",
          }),
        ],
        "tool_use",
      );
    }
  }

  if (draftTurn?.result.ok) {
    const caption = String(asRecord(captionTurn?.result.data).caption ?? "");
    if (includesAny(text, ["post it", "post now", "publish"])) {
      return textReply(
        `The draft is waiting for your approval. I did not post anything. Shared caption: ${caption}`,
      );
    }
    return textReply(
      `The look is ready and the draft is waiting for your approval. Nothing was posted. Shared caption: ${caption}`,
    );
  }

  if (typeof jobId === "string" && statusTurn) {
    const outputUrl = String(asRecord(statusTurn.result.data).outputUrl ?? "");
    return textReply(`The On-Model image is ready: ${outputUrl}`);
  }

  return textReply("Tell me which catalog clothes to use, which model, and whether you want a caption.");
}
