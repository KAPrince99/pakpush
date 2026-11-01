import { z } from "zod";
import { OnModelProviderBusyError } from "@/lib/ai/image-generation/on-model-retry";
import { AppError } from "@/lib/errors";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";

export const ON_MODEL_GENERATION_TOPIC = "on-model-generation";

export const ON_MODEL_QUEUE_MAX_DELIVERIES = 8;

export const ON_MODEL_QUEUE_VISIBILITY_TIMEOUT_SECONDS = 180;

export const ON_MODEL_QUEUE_CLAIM_STALE_MS = 150_000;

export const ON_MODEL_QUEUE_CONFLICT_RETRY_SECONDS = 60;

export const onModelQueueMessageSchema = z.object({
  generationId: onModelGenerationIdSchema,
});

export type OnModelQueueMessage = z.infer<typeof onModelQueueMessageSchema>;

export type OnModelQueueFailureAction = "retry" | "acknowledge" | "fail";

export function onModelGenerationQueueKey(generation: {
  id: string;
  updated_at: string;
}) {
  return `${generation.id}:${generation.updated_at}`;
}

export function onModelQueueHasCredentials() {
  return Boolean(
    process.env.VERCEL_OIDC_TOKEN ||
      process.env.VERCEL_QUEUE_TOKEN ||
      process.env.VERCEL_QUEUE_BASE_URL,
  );
}

export function shouldUseOnModelQueue(env: {
  nodeEnv: string | undefined;
  hasCredentials: boolean;
}) {
  return env.nodeEnv !== "development" || env.hasCredentials;
}

export function canClaimOnModelGeneration(input: {
  stage: "preparing" | "generating" | "saving";
  updatedAt: string;
  now: number;
  staleMs?: number;
}) {
  if (input.stage !== "generating") {
    return true;
  }

  const updatedAt = Date.parse(input.updatedAt);

  if (Number.isNaN(updatedAt)) {
    return true;
  }

  return input.now - updatedAt >= (input.staleMs ?? ON_MODEL_QUEUE_CLAIM_STALE_MS);
}

export function onModelQueueFailureAction(input: {
  error: unknown;
  deliveryCount: number;
  maxDeliveries?: number;
}): OnModelQueueFailureAction {
  if (input.error instanceof AppError && input.error.code === "NOT_FOUND") {
    return "acknowledge";
  }

  const exhausted =
    input.deliveryCount >= (input.maxDeliveries ?? ON_MODEL_QUEUE_MAX_DELIVERIES);

  if (input.error instanceof AppError && input.error.code === "CONFLICT") {
    return exhausted ? "acknowledge" : "retry";
  }

  return exhausted ? "fail" : "retry";
}

export function onModelQueueRetryDelaySeconds(error: unknown) {
  if (error instanceof OnModelProviderBusyError) {
    return error.retryAfterSeconds;
  }

  if (error instanceof AppError && error.code === "CONFLICT") {
    return ON_MODEL_QUEUE_CONFLICT_RETRY_SECONDS;
  }
}
