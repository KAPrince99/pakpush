import "server-only";

import { SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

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

const posthogLogProvider =
  posthogToken && posthogHost
    ? new LoggerProvider({
        resource: resourceFromAttributes({
          "service.name": "pakpush",
          "deployment.environment": process.env.NODE_ENV ?? "development",
        }),
        processors: [
          new BatchLogRecordProcessor({
            exporter: new OTLPLogExporter({
              url: `${posthogHost.replace(/\/$/, "")}/i/v1/logs`,
              headers: {
                Authorization: `Bearer ${posthogToken}`,
                "Content-Type": "application/json",
              },
            }),
          }),
        ],
      })
    : null;

const logger = posthogLogProvider?.getLogger("pakpush.posthog");

type ModelGenerationExecutionMode = "in_request" | "queue";

export function logModelGenerationScheduled(
  executionMode: ModelGenerationExecutionMode,
) {
  logger?.emit({
    body: "model generation scheduled",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      event: "model_generation_scheduled",
      execution_mode: executionMode,
    },
  });
}

export function logModelGenerationQueueFallback() {
  logger?.emit({
    body: "model generation queue fallback",
    severityNumber: SeverityNumber.WARN,
    attributes: {
      event: "model_generation_queue_fallback",
      execution_mode: "in_request",
    },
  });
}

export function registerPostHogLogShutdown() {
  if (!posthogLogProvider) {
    return;
  }

  process.once("SIGTERM", () => {
    void posthogLogProvider.shutdown().catch(() => {});
  });
}
