import "server-only";

import {
  buildOnModelBackRequestFromGeneration,
  buildOnModelRequestFromGeneration,
} from "@/lib/ai/on-model/prompts";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import type { AiObservabilityContext } from "@/lib/ai/posthog-openai";
import { OnModelProviderBusyError } from "@/lib/ai/image-generation/on-model-retry";
import { logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import { saveOnModelGenerationOutputUrl } from "@/services/on-model-generations/on-model-generation-write.service";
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

export type OnModelViewName = "front" | "back";

export type OnModelViewResult =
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

export function viewFailure(
  view: OnModelViewName,
  error: unknown,
  errorCode: OnModelGenerationErrorCode,
  context: string,
  pendingUrl?: string,
): OnModelViewResult {
  return { ok: false, view, error, errorCode, context, pendingUrl };
}

export function viewFailureMessage(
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
  observability: AiObservabilityContext,
): Promise<GeneratedImage> {
  const provider = getImageGenerationProvider();

  return provider.generateOnModel({
    images,
    prompt,
    observability,
  });
}

export async function runOnModelView(
  generation: OnModelGeneration,
  view: OnModelViewName,
  observability: AiObservabilityContext,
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
      image = await generateResolvedView(
        resolvedImages,
        request.prompt,
        observability,
      );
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
