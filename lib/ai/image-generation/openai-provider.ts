import "server-only";

import OpenAI, { toFile } from "openai";
import { serverEnv } from "@/lib/env/server";
import { AppError, logServerError } from "@/lib/errors";
import type {
  ImageGenerationProvider,
  ImageGenerationResult,
  ImageInput,
  StudioPortraitRequest,
  TryOnRequest,
} from "@/lib/ai/image-generation/types";

const OUTPUT_FORMAT = "webp" as const;
const OUTPUT_CONTENT_TYPE = "image/webp";

/**
 * `input_fidelity` is only accepted by gpt-image-1 and gpt-image-1.5 (not
 * gpt-image-2 or gpt-image-1-mini), which return a 400 if it is sent.
 */
function supportsInputFidelity(model: string): boolean {
  return model === "gpt-image-1" || model.startsWith("gpt-image-1.5");
}

async function toOpenAIFile(image: ImageInput) {
  return toFile(image.data, image.filename, { type: image.contentType });
}

async function runImageEdit(params: {
  images: ImageInput[];
  prompt: string;
  context: string;
}): Promise<ImageGenerationResult> {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError("Image generation is not configured.", "INTERNAL", 500);
  }

  const client = new OpenAI({ apiKey: serverEnv.OPENAI_API_KEY });

  try {
    const files = await Promise.all(params.images.map(toOpenAIFile));

    const response = await client.images.edit({
      model: serverEnv.GENERATION_MODEL,
      image: files.length === 1 ? files[0]! : files,
      prompt: params.prompt,
      size: serverEnv.GENERATION_IMAGE_SIZE,
      quality: serverEnv.GENERATION_QUALITY,
      output_format: OUTPUT_FORMAT,
      n: 1,
      ...(supportsInputFidelity(serverEnv.GENERATION_MODEL)
        ? { input_fidelity: serverEnv.GENERATION_INPUT_FIDELITY }
        : {}),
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

    logServerError(error, params.context);
    throw new AppError("Unable to generate image.", "INTERNAL", 500);
  }
}

export function createOpenAIProvider(): ImageGenerationProvider {
  return {
    async generateTryOn(request: TryOnRequest): Promise<ImageGenerationResult> {
      return runImageEdit({
        images: [request.modelImage, request.productImage],
        prompt: request.prompt,
        context: "openAIProvider.generateTryOn",
      });
    },

    async generateStudioPortrait(
      request: StudioPortraitRequest,
    ): Promise<ImageGenerationResult> {
      return runImageEdit({
        images: [request.sourceImage],
        prompt: request.prompt,
        context: "openAIProvider.generateStudioPortrait",
      });
    },
  };
}
