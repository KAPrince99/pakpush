import "server-only";

import { isOnModelGenerationReady, planOnModelViews } from "@/services/on-model-generations/generation-plan";
import { OnModelProviderBusyError } from "@/lib/ai/image-generation/on-model-retry";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import {
  claimOnModelGeneration,
  releaseOnModelGenerationClaim,
} from "@/services/on-model-generations/on-model-generation-claim.service";
import { getOnModelGenerationById } from "@/services/on-model-generations/on-model-generation-read.service";
import {
  markOnModelGenerationCompleted,
  markOnModelGenerationFailed,
} from "@/services/on-model-generations/on-model-generation-write.service";
import {
  runOnModelView,
  viewFailure,
  viewFailureMessage,
  type OnModelViewName,
} from "@/services/on-model-generations/run-on-model-view";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
} from "@/types/on-model-generation";

function failMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

async function failJob(
  generationId: string,
  error: unknown,
  errorCode: OnModelGenerationErrorCode,
  fallback: string,
  context: string,
  outputUrl?: string | null,
  outputBackUrl?: string | null,
): Promise<OnModelGeneration> {
  logServerError(error, context);

  // Prefer the composed fallback so partial-success copy
  // ("front photo is saved") is not replaced by a raw AppError.
  const message =
    fallback.includes("front photo is saved")
      ? fallback
      : failMessage(error, fallback);

  return markOnModelGenerationFailed(
    generationId,
    message,
    errorCode,
    outputUrl,
    outputBackUrl,
  );
}

async function finishGeneration(generation: OnModelGeneration) {
  if (!generation.output_url) {
    return markOnModelGenerationFailed(
      generation.id,
      "Unable to save the generated photo.",
      "save",
    );
  }

  if (
    generation.output_choice === "front_and_back" &&
    !generation.output_back_url
  ) {
    return markOnModelGenerationFailed(
      generation.id,
      "The back photo could not be generated. Your front photo is saved. Try again to finish the back.",
      "save",
    );
  }

  return markOnModelGenerationCompleted(
    generation.id,
    generation.output_url,
    generation.output_choice === "front_and_back"
      ? generation.output_back_url
      : undefined,
  );
}

export async function processLiveOnModelGeneration(
  generationId: string,
): Promise<OnModelGeneration> {
  let generation = await getOnModelGenerationById(generationId);

  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }

  if (generation.status === "failed") {
    return generation;
  }

  if (generation.status === "completed" || isOnModelGenerationReady(generation)) {
    return finishGeneration(generation);
  }

  try {
    generation = await claimOnModelGeneration(generation.id);
  } catch (error) {
    if (error instanceof OnModelProviderBusyError) {
      throw error;
    }

    if (
      error instanceof AppError &&
      (error.code === "CONFLICT" || error.code === "NOT_FOUND")
    ) {
      throw error;
    }

    return failJob(
      generation.id,
      error,
      "validation",
      "A model, a top front, and a bottom front are required.",
      "liveOnModelGenerationService.markGenerating",
    );
  }

  const observability = createAiObservabilityContext(
    generation.user_id,
    generation.id,
  );
  const plan = planOnModelViews(generation);
  const views: OnModelViewName[] = [];

  if (plan.generateFront) {
    views.push("front");
  }

  if (plan.generateBack) {
    views.push("back");
  }

  const settled = await Promise.allSettled(
    views.map((view) => runOnModelView(generation, view, observability)),
  );
  const results = settled.map((result, index) => {
    const view = views[index] ?? "front";

    if (result.status === "fulfilled") {
      return result.value;
    }

    return viewFailure(
      view,
      result.reason,
      "provider",
      "liveOnModelGenerationService.generateView",
    );
  });
  const withBusy = results.map((result) =>
    !result.ok && result.error instanceof OnModelProviderBusyError
      ? { ...result, busy: true }
      : result,
  );
  const saved = await getOnModelGenerationById(generation.id);
  const current = saved ?? generation;
  const failure =
    withBusy.find((result) => !result.ok && !result.busy && result.view === "front") ??
    withBusy.find((result) => !result.ok && !result.busy);
  const busy = withBusy.find((result) => !result.ok && result.busy);

  if (failure && !failure.ok) {
    const pendingFront = withBusy.find(
      (result) => !result.ok && result.view === "front",
    );
    const pendingBack = withBusy.find(
      (result) => !result.ok && result.view === "back",
    );
    const preservedFrontUrl =
      current.output_url ??
      (pendingFront && !pendingFront.ok ? pendingFront.pendingUrl : undefined);
    const preservedBackUrl =
      current.output_back_url ??
      (pendingBack && !pendingBack.ok ? pendingBack.pendingUrl : undefined);

    return failJob(
      generation.id,
      failure.error,
      failure.errorCode,
      viewFailureMessage(failure, Boolean(preservedFrontUrl)),
      failure.context,
      preservedFrontUrl,
      preservedBackUrl,
    );
  }

  if (busy && !busy.ok && busy.error instanceof OnModelProviderBusyError) {
    try {
      await releaseOnModelGenerationClaim(generation.id);
    } catch (error) {
      logServerError(error, "liveOnModelGenerationService.releaseClaim");
    }

    throw busy.error;
  }

  try {
    return await finishGeneration(current);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "save",
      "Unable to save the generated photo.",
      "liveOnModelGenerationService.complete",
      current.output_url,
      current.output_back_url,
    );
  }
}
