import "server-only";

import { createOpenAIProvider } from "@/lib/ai/image-generation/openai-provider";
import type { ImageGenerationProvider } from "@/lib/ai/image-generation/types";

export function getImageGenerationProvider(): ImageGenerationProvider {
  return createOpenAIProvider();
}

export type {
  FlatLayRequest,
  ImageGenerationProvider,
  ImageGenerationResult,
  ImageInput,
  ImageReferenceRequest,
  OnModelRequest,
  StudioPortraitRequest,
  TryOnRequest,
  TryOnResult,
} from "@/lib/ai/image-generation/types";
