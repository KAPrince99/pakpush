import "server-only";

import { toFile } from "openai";
import { buildClothingSecondPassPrompt } from "@/features/generations/prompt";
import {
  captureOpenAIGeneration,
  createOpenAIClient,
} from "@/lib/ai/posthog-openai";
import { serverEnv } from "@/lib/env/server";
import { AppError, logServerError } from "@/lib/errors";
import {
  ON_MODEL_PROVIDER_ATTEMPTS,
  OnModelProviderBusyError,
  isRetryableOnModelProviderError,
  onModelProviderBusyRetrySeconds,
  onModelProviderRetryDelayMs,
} from "@/lib/ai/image-generation/on-model-retry";
import type {
  CampaignProductShotRequest,
  FlatLayRequest,
  ImageGenerationProvider,
  ImageGenerationResult,
  ImageInput,
  AiImageGenerationRequest,
  ImageReferenceRequest,
  ReferenceTryOnRequest,
  StudioPortraitRequest,
  TryOnRequest,
} from "@/lib/ai/image-generation/types";

const OUTPUT_FORMAT = "webp" as const;
const OUTPUT_CONTENT_TYPE = "image/webp";
const OPENAI_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_EDIT_ATTEMPTS = 3;

/**
 * `input_fidelity` is only accepted by gpt-image-1 and gpt-image-1.5 (not
 * gpt-image-2 or gpt-image-1-mini), which return a 400 if it is sent.
 */
function supportsInputFidelity(model: string): boolean {
  return model === "gpt-image-1" || model.startsWith("gpt-image-1.5");
}

function isModerationBlockedError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const record = error as { code?: unknown; error?: { code?: unknown } };
  return (
    record.code === "moderation_blocked" ||
    record.error?.code === "moderation_blocked"
  );
}

type ModerationDetails = {
  stage?: string;
  categories?: unknown;
};

function getModerationDetails(error: unknown): ModerationDetails | null {
  if (!error || typeof error !== "object") {
    return null;
  }

  const nested = (error as { error?: { moderation_details?: unknown } }).error
    ?.moderation_details;

  if (!nested || typeof nested !== "object") {
    return null;
  }

  const details = nested as {
    moderation_stage?: unknown;
    categories?: unknown;
  };

  return {
    stage:
      typeof details.moderation_stage === "string"
        ? details.moderation_stage
        : undefined,
    categories: details.categories,
  };
}

/** Output-stage blocks are often false positives; same inputs usually pass on retry. */
function isRetryableModerationError(error: unknown): boolean {
  if (!isModerationBlockedError(error)) {
    return false;
  }

  const stage = getModerationDetails(error)?.stage;
  return stage === "output" || stage == null;
}

function isRetryableNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  const cause =
    "cause" in error && error.cause instanceof Error
      ? error.cause.message.toLowerCase()
      : "";
  const code =
    "cause" in error &&
    error.cause &&
    typeof error.cause === "object" &&
    "code" in error.cause
      ? String((error.cause as { code?: string }).code)
      : "";

  return (
    code === "UND_ERR_SOCKET" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "EPIPE" ||
    message.includes("terminated") ||
    message.includes("other side closed") ||
    message.includes("fetch failed") ||
    cause.includes("other side closed") ||
    cause.includes("terminated")
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function toOpenAIFile(image: ImageInput) {
  return toFile(image.data, image.filename, { type: image.contentType });
}

function resultAsImageInput(
  result: ImageGenerationResult,
  filename: string,
): ImageInput {
  return {
    data: result.imageBuffer,
    contentType: result.contentType,
    filename,
  };
}

const CLOTHING_SAFETY_FILTER_MESSAGE =
  "This take was blocked by the image safety filter. Try a different top photo (flat lay or hanger works best) or generate without clothing.";

function isClothingSafetyError(error: unknown): boolean {
  return (
    error instanceof AppError &&
    error.code === "VALIDATION" &&
    error.message === CLOTHING_SAFETY_FILTER_MESSAGE
  );
}

async function applyClothingSecondPass(
  base: ImageGenerationResult,
  clothingImage: ImageInput,
  context: string,
  lockColorGrade: boolean,
  observability: AiImageGenerationRequest["observability"],
): Promise<ImageGenerationResult> {
  try {
    return await runImageEdit({
      images: [resultAsImageInput(base, "campaign.webp"), clothingImage],
      prompt: buildClothingSecondPassPrompt({ lockColorGrade }),
      context,
      observability,
      inputFidelity: "high",
    });
  } catch (error) {
    if (!isClothingSafetyError(error)) {
      throw error;
    }

    logServerError(error, `${context}.retryConservative`);

    try {
      return await runImageEdit({
        images: [resultAsImageInput(base, "campaign.webp"), clothingImage],
        prompt: buildClothingSecondPassPrompt({
          lockColorGrade,
          conservative: true,
        }),
        context: `${context}.conservative`,
        observability,
        inputFidelity: "high",
      });
    } catch (retryError) {
      if (!isClothingSafetyError(retryError)) {
        throw retryError;
      }

      logServerError(retryError, `${context}.keptGlassesOnly`);
      return base;
    }
  }
}

async function runImageEdit(params: {
  images: ImageInput[];
  prompt: string;
  context: string;
  observability: AiImageGenerationRequest["observability"];
  /** Override env fidelity when the active model supports it. */
  inputFidelity?: "low" | "high";
  /** Override GENERATION_MODEL for this call. */
  model?: string;
  /**
   * Override GENERATION_IMAGE_SIZE for this call.
   * gpt-image-2 accepts custom WIDTHxHEIGHT (multiples of 16); older models
   * only accept 1024x1024 | 1024x1536 | 1536x1024.
   */
  size?: string;
  /** Override GENERATION_QUALITY for this call. */
  quality?: "low" | "medium" | "high";
  /**
   * On-Model retries a rate limit or a dropped connection, and fails a
   * rejected prompt or blocked image on the first answer.
   */
  retryPolicy?: "default" | "on-model";
}): Promise<ImageGenerationResult> {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError("Image generation is not configured.", "INTERNAL", 500);
  }

  const client = createOpenAIClient({
    apiKey: serverEnv.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
    maxRetries: 0,
  });

  const files = await Promise.all(params.images.map(toOpenAIFile));
  let lastError: unknown;
  const model = params.model ?? serverEnv.GENERATION_MODEL;
  const inputFidelity =
    params.inputFidelity ?? serverEnv.GENERATION_INPUT_FIDELITY;
  const maxAttempts =
    params.retryPolicy === "on-model"
      ? ON_MODEL_PROVIDER_ATTEMPTS
      : MAX_EDIT_ATTEMPTS;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const attemptStartedAt = Date.now();
    try {
      const response = await client.images.edit({
        model,
        image: files.length === 1 ? files[0]! : files,
        prompt: params.prompt,
        size: params.size ?? serverEnv.GENERATION_IMAGE_SIZE,
        quality: params.quality ?? serverEnv.GENERATION_QUALITY,
        output_format: OUTPUT_FORMAT,
        n: 1,
        // PostHog's OpenAI wrapper does not instrument images.edit, so the
        // posthog* tracking fields would be forwarded to OpenAI and rejected
        // ("Unknown parameter: 'posthogDistinctId'"). Do not spread them here;
        // record the call with captureOpenAIGeneration instead.
        ...(supportsInputFidelity(model)
          ? { input_fidelity: inputFidelity }
          : {}),
      });

      captureOpenAIGeneration({
        observability: params.observability,
        model,
        latencySeconds: (Date.now() - attemptStartedAt) / 1000,
      });

      const base64 = response.data?.[0]?.b64_json;

      if (!base64) {
        throw new AppError(
          "Image generation returned no output.",
          "INTERNAL",
          500,
        );
      }

      return {
        imageBuffer: Buffer.from(base64, "base64"),
        contentType: OUTPUT_CONTENT_TYPE,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      captureOpenAIGeneration({
        observability: params.observability,
        model,
        latencySeconds: (Date.now() - attemptStartedAt) / 1000,
        error,
      });

      lastError = error;

      if (params.retryPolicy === "on-model") {
        if (
          attempt < maxAttempts &&
          isRetryableOnModelProviderError(error)
        ) {
          logServerError(
            error,
            `${params.context}.retryable (attempt ${attempt}/${maxAttempts})`,
          );
          await wait(onModelProviderRetryDelayMs(error, attempt));
          continue;
        }

        logServerError(error, params.context);

        if (isModerationBlockedError(error)) {
          throw AppError.validation(
            "This take was blocked by the image safety filter. Try again with a different photo.",
          );
        }

        if (isRetryableOnModelProviderError(error)) {
          throw new OnModelProviderBusyError(
            onModelProviderBusyRetrySeconds(error, attempt),
          );
        }

        throw new AppError("Unable to generate image.", "INTERNAL", 500);
      }

      if (attempt < MAX_EDIT_ATTEMPTS && isRetryableNetworkError(error)) {
        logServerError(
          error,
          `${params.context}.retryable (attempt ${attempt}/${MAX_EDIT_ATTEMPTS})`,
        );
        await wait(1000 * attempt);
        continue;
      }

      if (attempt < MAX_EDIT_ATTEMPTS && isRetryableModerationError(error)) {
        const details = getModerationDetails(error);
        logServerError(
          {
            message: "Output safety filter blocked this take; retrying.",
            stage: details?.stage,
            categories: details?.categories,
            requestID: (error as { requestID?: string }).requestID,
          },
          `${params.context}.moderationRetry (attempt ${attempt}/${MAX_EDIT_ATTEMPTS})`,
        );
        await wait(500 * attempt);
        continue;
      }

      logServerError(error, params.context);

      if (isModerationBlockedError(error)) {
        throw AppError.validation(
          params.context.includes(".clothing")
            ? CLOTHING_SAFETY_FILTER_MESSAGE
            : "This take was blocked by the image safety filter. Try again with a different photo.",
        );
      }

      throw new AppError("Unable to generate image.", "INTERNAL", 500);
    }
  }

  logServerError(lastError, params.context);
  throw new AppError("Unable to generate image.", "INTERNAL", 500);
}

export function createOpenAIProvider(): ImageGenerationProvider {
  return {
    async generateTryOn(request: TryOnRequest): Promise<ImageGenerationResult> {
      const glasses = await runImageEdit({
        images: [
          request.modelImage,
          request.productImage,
          ...(request.sideImage ? [request.sideImage] : []),
          ...(request.shapeReferenceImage ? [request.shapeReferenceImage] : []),
        ],
        prompt: request.prompt,
        context: "openAIProvider.generateTryOn",
        observability: request.observability,
        inputFidelity: "high",
      });

      if (!request.clothingImage) {
        return glasses;
      }

      return applyClothingSecondPass(
        glasses,
        request.clothingImage,
        "openAIProvider.generateTryOn.clothing",
        false,
        request.observability,
      );
    },

    async generateStudioPortrait(
      request: StudioPortraitRequest,
    ): Promise<ImageGenerationResult> {
      if (request.sourceImages.length === 0) {
        throw AppError.validation("At least one identity photo is required.");
      }

      return runImageEdit({
        images: [request.styleReferenceImage, ...request.sourceImages],
        prompt: request.prompt,
        context: "openAIProvider.generateStudioPortrait",
        observability: request.observability,
      });
    },

    async generateReferenceTryOn(
      request: ReferenceTryOnRequest,
    ): Promise<ImageGenerationResult> {
      const glasses = await runImageEdit({
        images: [
          request.referenceImage,
          request.modelImage,
          request.productImage,
          ...(request.sideImage ? [request.sideImage] : []),
          ...(request.shapeReferenceImage ? [request.shapeReferenceImage] : []),
        ],
        prompt: request.prompt,
        context: "openAIProvider.generateReferenceTryOn",
        observability: request.observability,
        inputFidelity: "high",
      });

      if (!request.clothingImage) {
        return glasses;
      }

      return applyClothingSecondPass(
        glasses,
        request.clothingImage,
        "openAIProvider.generateReferenceTryOn.clothing",
        Boolean(request.lockGrayscale),
        request.observability,
      );
    },

    async generateCampaignProductShot(
      request: CampaignProductShotRequest,
    ): Promise<ImageGenerationResult> {
      // Pass 1 (optional): lock the original product frame, change lenses only.
      let productImage = request.frameImage;

      if (request.lensRecolorPrompt) {
        const recolored = await runImageEdit({
          images: [request.frameImage],
          prompt: request.lensRecolorPrompt,
          context: "openAIProvider.generateCampaignProductShot.lensRecolor",
          observability: request.observability,
          inputFidelity: "high",
        });

        productImage = {
          data: recolored.imageBuffer,
          contentType: recolored.contentType,
          filename: "product-frame-locked.webp",
        };
      }

      // Pass 2: product first (frame lock), scene second (pose/background).
      return runImageEdit({
        images: [productImage, request.referenceImage],
        prompt: request.sceneCompositePrompt,
        context: "openAIProvider.generateCampaignProductShot.sceneComposite",
        observability: request.observability,
        inputFidelity: "high",
      });
    },

    async generateImageReference(
      request: ImageReferenceRequest,
    ): Promise<ImageGenerationResult> {
      if (request.images.length === 0) {
        throw AppError.validation("At least one image is required.");
      }

      return runImageEdit({
        images: request.images,
        prompt: request.prompt,
        context: "openAIProvider.generateImageReference",
        observability: request.observability,
      });
    },

    async generateOnModel(request): Promise<ImageGenerationResult> {
      if (request.images.length === 0) {
        throw AppError.validation("At least one image is required.");
      }

      return runImageEdit({
        images: request.images,
        prompt: request.prompt,
        context: "openAIProvider.generateOnModel",
        observability: request.observability,
        size: "1024x1280",
        quality: "medium",
        retryPolicy: "on-model",
      });
    },

    async generateFlatLay(
      request: FlatLayRequest,
    ): Promise<ImageGenerationResult> {
      if (request.images.length === 0) {
        throw AppError.validation("At least one image is required.");
      }

      return runImageEdit({
        images: request.images,
        prompt: request.prompt,
        context: "openAIProvider.generateFlatLay",
        observability: request.observability,
        size: "1024x1280",
        quality: "medium",
      });
    },
  };
}
