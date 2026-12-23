import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { AppError } from "@/lib/errors";
import { serverEnv } from "@/lib/env/server";

const SELLER_AGENT_MODEL_DEFAULT = "claude-sonnet-5-6";

export function getAnthropicApiKey(): string {
  const key = serverEnv.ANTHROPIC_API_KEY?.trim() ?? "";
  if (!key) {
    throw new AppError(
      "The agent is not configured yet.",
      "INTERNAL",
      500,
    );
  }
  return key;
}

export function getAnthropicModel(): string {
  return serverEnv.ANTHROPIC_MODEL?.trim() || SELLER_AGENT_MODEL_DEFAULT;
}

export function createAnthropicClient(): Anthropic {
  return new Anthropic({ apiKey: getAnthropicApiKey() });
}
