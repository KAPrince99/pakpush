import "server-only";

import { createOpenAIProvider } from "@/lib/ai/image-generation/openai-provider";
import type { ImageGenerationProvider } from "@/lib/ai/image-generation/types";

export function getImageGenerationProvider(): ImageGenerationProvider {
  return createOpenAIProvider();
}

export type {
  ImageGenerationProvider,
  ImageGenerationResult,
  ImageInput,
  OutfitReferenceRequest,
  StudioPortraitRequest,
  TryOnRequest,
  TryOnResult,
} from "@/lib/ai/image-generation/types";
