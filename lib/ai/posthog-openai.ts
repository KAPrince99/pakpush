import "server-only";

import { OpenAI as PostHogOpenAI } from "@posthog/ai/openai";
import NativeOpenAI from "openai";
import { PostHog } from "posthog-node";

export type AiObservabilityContext = {
  posthogDistinctId: string;
  posthogTraceId: string;
  posthogProperties: {
    $ai_session_id: string;
  };
};

const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

if (!posthogToken && process.env.NODE_ENV !== "production") {
  console.warn(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

if (!posthogHost && process.env.NODE_ENV !== "production") {
  console.warn(
    "NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_HOST is configured",
  );
}

const posthog =
  posthogToken && posthogHost
    ? new PostHog(posthogToken, {
        host: posthogHost,
        privacyMode: false,
        flushAt: 1,
        flushInterval: 0,
        requestTimeout: 2000,
        fetchRetryCount: 0,
      })
    : null;

type OpenAIOptions = Omit<
  NonNullable<ConstructorParameters<typeof NativeOpenAI>[0]>,
  "apiKey"
> & { apiKey: string };

/**
 * Uses PostHog's drop-in OpenAI wrapper when configured, while preserving the
 * existing OpenAI client as a no-op analytics fallback for local development.
 */
export function createOpenAIClient(options: OpenAIOptions): PostHogOpenAI {
  if (posthog) {
    // PostHog's wrapper config types are stricter than the OpenAI SDK's (e.g. baseURL null).
    // The options are passed through unchanged, so the cast only bridges the type gap.
    return new PostHogOpenAI({
      ...options,
      posthog,
    } as ConstructorParameters<typeof PostHogOpenAI>[0]);
  }

  return new NativeOpenAI(options) as unknown as PostHogOpenAI;
}

export function createAiObservabilityContext(
  distinctId: string,
  sessionId: string,
): AiObservabilityContext {
  return {
    posthogDistinctId: distinctId,
    posthogTraceId: crypto.randomUUID(),
    posthogProperties: {
      $ai_session_id: sessionId,
    },
  };
}

export function aiObservabilityOptions(
  context: AiObservabilityContext | undefined,
) {
  return posthog && context ? context : {};
}

/**
 * Records one `$ai_generation` event for a call PostHog's OpenAI wrapper does not
 * instrument (for example `images.edit`), so it shows up in PostHog's AI view.
 * Prompts and image data are intentionally not sent; only model, latency, status,
 * and the seller/trace IDs are included.
 */
export function captureOpenAIGeneration(options: {
  observability: AiObservabilityContext | undefined;
  model: string;
  latencySeconds: number;
  error?: unknown;
}) {
  if (!posthog || !options.observability) {
    return;
  }

  const { observability, error } = options;
  const status = (error as { status?: unknown } | undefined)?.status;
  const errorMessage =
    error instanceof Error ? error.message : error ? String(error) : undefined;

  posthog.capture({
    distinctId: observability.posthogDistinctId,
    event: "$ai_generation",
    properties: {
      $ai_trace_id: observability.posthogTraceId,
      ...observability.posthogProperties,
      $ai_provider: "openai",
      $ai_model: options.model,
      $ai_latency: options.latencySeconds,
      $ai_http_status: error ? (typeof status === "number" ? status : 500) : 200,
      $ai_is_error: Boolean(error),
      ...(errorMessage ? { $ai_error: errorMessage } : {}),
    },
  });
}
