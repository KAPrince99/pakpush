import "server-only";

import {
  buildOnModelBackRequestFromGeneration,
  buildOnModelRequestFromGeneration,
} from "@/features/on-model/prompt";
import {
  isOnModelGenerationReady,
  planOnModelViews,
} from "@/features/on-model/generation-plan";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { OnModelProviderBusyError } from "@/lib/ai/image-generation/on-model-retry";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  claimOnModelGeneration,
  getOnModelGenerationById,
  markOnModelGenerationCompleted,
  markOnModelGenerationFailed,
  releaseOnModelGenerationClaim,
  saveOnModelGenerationOutputUrl,
} from "@/services/on-model-generations/on-model-generation.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { ImageInput } from "@/lib/ai/image-generation/types";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
} from "@/types/on-model-generation";

const SAVE_ATTEMPTS = 3;

const ON_MODEL_IMAGE_OPTIONS = {
  maxEdge: 1280,
  format: "jpeg" as const,
  jpegQuality: 82,
};

type GeneratedImage = {
  imageBuffer: Buffer;
  contentType: string;
};

type PromptRequest = {
  images: Array<{ url: string; filename: string }>;
  prompt: string;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

  return markOnModelGenerationFailed(
    generationId,
    failMessage(error, fallback),
    errorCode,
    outputUrl,
    outputBackUrl,
  );
}

async function uploadGeneratedFile(
  generation: OnModelGeneration,
  image: GeneratedImage,
  fileName: "output" | "output-back",
): Promise<string> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= SAVE_ATTEMPTS; attempt++) {
    try {
      const { publicUrl } = await uploadGenerationOutput(
        generation.user_id,
        generation.id,
        image.imageBuffer,
        { contentType: image.contentType, fileName },
      );

      return publicUrl;
    } catch (error) {
      lastError = error;
      logServerError(
        error,
        `liveOnModelGenerationService.uploadGeneratedFile.retry (attempt ${attempt}/${SAVE_ATTEMPTS})`,
      );

      if (attempt < SAVE_ATTEMPTS) {
        await wait(500 * attempt);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to save the generated photo.");
}

async function resolveViewImages(request: PromptRequest): Promise<ImageInput[]> {
  return Promise.all(
    request.images.map((image) =>
      resolveImageInput(image.url, image.filename, ON_MODEL_IMAGE_OPTIONS),
    ),
  );
}

async function generateResolvedView(
  images: ImageInput[],
  prompt: string,
): Promise<GeneratedImage> {
  const provider = getImageGenerationProvider();

  return provider.generateOnModel({
    images,
    prompt,
  });
}

type OnModelViewName = "front" | "back";

type OnModelViewResult =
  | { ok: true; view: OnModelViewName }
  | {
      ok: false;
      view: OnModelViewName;
      error: unknown;
      errorCode: OnModelGenerationErrorCode;
      context: string;
      pendingUrl?: string;
      busy?: boolean;
    };

function viewFailure(
  view: OnModelViewName,
  error: unknown,
  errorCode: OnModelGenerationErrorCode,
  context: string,
  pendingUrl?: string,
): OnModelViewResult {
  return { ok: false, view, error, errorCode, context, pendingUrl };
}

function viewFailureMessage(
  failure: Extract<OnModelViewResult, { ok: false }>,
  hasFrontUrl: boolean,
) {
  if (failure.view === "front") {
    if (failure.errorCode === "network") {
      return "Unable to load the uploaded photos.";
    }

    if (failure.errorCode === "prompt") {
      return "Unable to build the on-model prompt.";
    }

    if (failure.errorCode === "save") {
      return "Unable to save the generated photo.";
    }

    return "Unable to generate image.";
  }

  const savedFront = hasFrontUrl
    ? " Your front photo is saved. Try again to finish the back."
    : " Try again to finish the back.";

  if (failure.errorCode === "prompt") {
    return "Unable to build the back prompt.";
  }

  if (failure.errorCode === "save") {
    return `The back photo could not be saved.${savedFront}`;
  }

  return `The back photo could not be generated.${savedFront}`;
}

async function runOnModelView(
  generation: OnModelGeneration,
  view: OnModelViewName,
): Promise<OnModelViewResult> {
  const label = view === "front" ? "Front" : "Back";

  try {
    const request =
      view === "front"
        ? buildOnModelRequestFromGeneration(generation)
        : buildOnModelBackRequestFromGeneration(generation);
    let resolvedImages: ImageInput[];

    try {
      resolvedImages = await resolveViewImages(request);
    } catch (error) {
      return viewFailure(
        view,
        error,
        "network",
        `liveOnModelGenerationService.resolve${label}`,
      );
    }

    let image: GeneratedImage;

    try {
      image = await generateResolvedView(resolvedImages, request.prompt);
    } catch (error) {
      if (error instanceof OnModelProviderBusyError) {
        throw error;
      }

      return viewFailure(
        view,
        error,
        "provider",
        `liveOnModelGenerationService.generate${label}`,
      );
    }

    let publicUrl: string;

    try {
      publicUrl = await uploadGeneratedFile(
        generation,
        image,
        view === "front" ? "output" : "output-back",
      );
    } catch (error) {
      return viewFailure(
        view,
        error,
        "save",
        `liveOnModelGenerationService.save${label}`,
      );
    }

    try {
      await saveOnModelGenerationOutputUrl(generation.id, view, publicUrl);
    } catch (error) {
      return viewFailure(
        view,
        error,
        "save",
        `liveOnModelGenerationService.record${label}`,
        publicUrl,
      );
    }

    return { ok: true, view };
  } catch (error) {
    if (error instanceof OnModelProviderBusyError) {
      throw error;
    }

    return viewFailure(
      view,
      error,
      "prompt",
      `liveOnModelGenerationService.build${label}Prompt`,
    );
  }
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

  const plan = planOnModelViews(generation);
  const views: OnModelViewName[] = [];

  if (plan.generateFront) {
    views.push("front");
  }

  if (plan.generateBack) {
    views.push("back");
  }

  const settled = await Promise.allSettled(
    views.map((view) => runOnModelView(generation, view)),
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

    return failJob(
      generation.id,
      failure.error,
      failure.errorCode,
      viewFailureMessage(failure, Boolean(current.output_url)),
      failure.context,
      pendingFront && !pendingFront.ok ? pendingFront.pendingUrl : undefined,
      pendingBack && !pendingBack.ok ? pendingBack.pendingUrl : undefined,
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
