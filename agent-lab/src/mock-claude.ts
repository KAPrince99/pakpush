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

function namedBackground(text: string) {
  if (text.includes("yellow lamp")) {
    return "yellow lamp";
  }
  if (text.includes("ivory")) {
    return "ivory";
  }
  if (text.includes("white")) {
    return "white";
  }
  return null;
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

function foundMatch(turn: ToolTurn | undefined) {
  const data = asRecord(turn?.result.data);
  const match = asRecord(data.match);
  return data.outcome === "found" && typeof match.id === "string" ? match : null;
}

function catalogFindTurns(turns: ToolTurn[]) {
  return turns.filter((turn) => turn.name === "find_catalog_items");
}

export function createMockClaudeMessage(messages: MessageParam[]): MockClaudeResponse {
  const text = userText(messages).toLowerCase();
  const turns = collectToolTurns(messages);
  const catalogTurns = catalogFindTurns(turns);
  const modelTurn = lastResult(turns, "find_model");
  const backgroundTurn = lastResult(turns, "find_background");
  const channelsTurn = lastResult(turns, "list_channels");
  const startTurn = lastResult(turns, "start_on_model_generation");
  const statusTurn = lastResult(turns, "get_generation_status");
  const captionTurn = lastResult(turns, "generate_caption");
  const draftTurn = lastResult(turns, "prepare_post_draft");
  const failedFind = [...catalogTurns, modelTurn, backgroundTurn].find(
    (turn) => turn && !turn.result.ok,
  );

  if (failedFind) {
    return textReply(
      `I could not look that up: ${failedFind.result.error ?? "unknown error"}. I will not invent items.`,
    );
  }

  if (wantsCatalogOnly(text)) {
    if (catalogTurns.length === 0) {
      return reply([toolUse("find_catalog_items")], "tool_use");
    }
    const options =
      (asRecord(catalogTurns[0]?.result.data).options as Array<{
        name: string;
        type: string;
      }>) ?? [];
    const names = options.map((item) => `${item.name} (${item.type})`).join(", ");
    return textReply(`You have: ${names}.`);
  }

  if (text.includes("red sequin cape")) {
    return textReply("The red sequin cape is not in your catalog.");
  }

  const garments = matchCatalogItems(text);
  const model = matchModel(text);
  const backgroundName = namedBackground(text);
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
    if (model && !modelTurn) {
      return reply([toolUse("find_model", { name: model.name })], "tool_use");
    }
    return textReply(
      model
        ? `What clothes do you want ${model.name} to wear?`
        : "What clothes do you want the model to wear?",
    );
  }

  if (wantsGeneration && !model) {
    return textReply("Which model should I use?");
  }

  const neededCatalogFinds = garments.filter(
    (item) =>
      !catalogTurns.some(
        (turn) =>
          String(turn.input.name ?? "").toLowerCase() === item.name.toLowerCase(),
      ),
  );
  if (neededCatalogFinds.length > 0 || (model && !modelTurn) || (backgroundName && !backgroundTurn)) {
    const calls = [];
    for (const item of neededCatalogFinds) {
      calls.push(toolUse("find_catalog_items", { name: item.name }));
    }
    if (model && !modelTurn) {
      calls.push(toolUse("find_model", { name: model.name }));
    }
    if (backgroundName && !backgroundTurn) {
      calls.push(toolUse("find_background", { name: backgroundName }));
    }
    if (wantsDraft(text) && !channelsTurn) {
      calls.push(toolUse("list_channels"));
    }
    return reply(calls, "tool_use");
  }

  const foundGarments = catalogTurns
    .map((turn) => foundMatch(turn))
    .filter((match): match is Record<string, unknown> => Boolean(match));
  const foundModel = foundMatch(modelTurn);
  const foundBackground = foundMatch(backgroundTurn);

  if (wantsGeneration && foundGarments.length === 0) {
    return textReply("What clothes do you want the model to wear?");
  }

  if (wantsGeneration && !foundModel) {
    return textReply("Which model should I use?");
  }

  if (wantsGeneration && !startTurn) {
    const top = foundGarments.find(
      (item) => item.type === "top" || item.type === "product",
    );
    const bottom = foundGarments.find((item) => item.type === "bottom");

    return reply(
      [
        toolUse("start_on_model_generation", {
          modelId: foundModel?.id,
          ...(top ? { topItemId: top.id } : {}),
          ...(bottom ? { bottomItemId: bottom.id } : {}),
          ...(foundBackground ? { backgroundId: foundBackground.id } : {}),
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

  return textReply("Tell me which catalog clothes to use and which model.");
}
