import Anthropic from "@anthropic-ai/sdk";
import type {
  ContentBlock,
  MessageParam,
  ToolResultBlockParam,
} from "@anthropic-ai/sdk/resources/messages";
import { createMockClaudeMessage } from "./mock-claude.js";
import { executeTool, TOOL_DEFINITIONS } from "./tools.js";

const MAX_TOOL_CALLS = 12;
const MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-5-6";

export function shouldMockClaude() {
  const key = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  return (
    process.env.AGENT_LAB_MOCK_CLAUDE === "1" ||
    key === "" ||
    key.toLowerCase() === "mock"
  );
}

export const SYSTEM_PROMPT = `You are the Pakpush seller agent for the On-Model studio.

Help the seller dress a model in catalog clothes, wait for the generated image, write one shared caption, and prepare a post draft.

Rules:
- Use only IDs returned by tools. Never invent catalog items, models, backgrounds, channels, or job IDs.
- If a required garment, model, or channel is missing, ask the seller. Do not guess.
- After start_on_model_generation, poll get_generation_status until the job is completed or failed.
- Generate one caption with generate_caption. Use that same caption for every selected channel.
- Call prepare_post_draft only after a completed job.
- You never post, publish, queue, or schedule to Buffer or any social network.
- prepare_post_draft only creates a draft with status waiting_for_approval. Tell the seller they must approve in the push sheet.
- If a tool fails, explain the failure. Do not invent fallback items or pretend the job succeeded.
- Keep the final reply short and concrete.`;

function printBlock(title: string, value: unknown) {
  console.log(`\n===== ${title} =====`);
  console.log(JSON.stringify(value, null, 2));
}

function textFromContent(content: ContentBlock[]): string {
  return content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

export async function runAgentLoop(userMessage: string): Promise<string> {
  const mockClaude = shouldMockClaude();
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!mockClaude && !apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is missing. Add a real key, or set ANTHROPIC_API_KEY=mock.",
    );
  }

  if (mockClaude) {
    console.log(
      "MOCK CLAUDE is on. No Anthropic request is sent. Tool calls still run against mock Pakpush data.",
    );
  }

  const client = mockClaude ? null : new Anthropic({ apiKey });
  const messages: MessageParam[] = [{ role: "user", content: userMessage }];
  let toolCalls = 0;

  while (true) {
    const request = {
      model: MODEL,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      tools: TOOL_DEFINITIONS,
      messages,
    };
    printBlock(mockClaude ? "MOCK CLAUDE REQUEST" : "CLAUDE REQUEST", request);

    const response = mockClaude
      ? createMockClaudeMessage(messages)
      : await client!.messages.create(request);
    printBlock(mockClaude ? "MOCK CLAUDE RESPONSE" : "CLAUDE RESPONSE", {
      id: response.id,
      stop_reason: response.stop_reason,
      content: response.content,
      usage: response.usage,
    });

    messages.push({
      role: "assistant",
      content: response.content as MessageParam["content"],
    });

    if (response.stop_reason !== "tool_use") {
      const text = textFromContent(response.content as ContentBlock[]);
      if (response.stop_reason === "max_tokens") {
        return text || "Claude hit the max token limit before finishing.";
      }
      return text || "Claude finished without a text reply.";
    }

    const toolUses = response.content.filter(
      (block): block is Extract<(typeof response.content)[number], { type: "tool_use" }> =>
        block.type === "tool_use",
    );
    const toolResults: ToolResultBlockParam[] = [];

    for (const toolUse of toolUses) {
      toolCalls += 1;
      if (toolCalls > MAX_TOOL_CALLS) {
        return `Stopped after ${MAX_TOOL_CALLS} tool calls so the loop cannot run forever.`;
      }

      printBlock("TOOL CALL", {
        id: toolUse.id,
        name: toolUse.name,
        input: toolUse.input,
      });

      const result = executeTool(toolUse.name, toolUse.input);
      printBlock("TOOL RESULT", result);

      toolResults.push({
        type: "tool_result",
        tool_use_id: toolUse.id,
        content: JSON.stringify(result),
        is_error: !result.ok,
      });
    }

    messages.push({
      role: "user",
      content: toolResults,
    });
  }
}
