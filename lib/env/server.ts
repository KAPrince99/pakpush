import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  CLERK_SECRET_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  // Optional so dummy generation mode works without a key; validated at call time.
  OPENAI_API_KEY: z.string().min(1).optional(),
  // Optional so local UI still boots without Claude; validated at agent call time.
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_MODEL: z.string().min(1).optional(),
  BUFFER_CLIENT_ID: z.string().min(1).optional(),
  BUFFER_CLIENT_SECRET: z.string().min(1).optional(),
  BUFFER_REDIRECT_URI: z.string().url().optional(),
  GENERATION_MODEL: z.string().min(1).default("gpt-image-2"),
  GENERATION_QUALITY: z.enum(["low", "medium", "high"]).default("medium"),
  GENERATION_INPUT_FIDELITY: z.enum(["low", "high"]).default("low"),
  GENERATION_IMAGE_SIZE: z
    .enum(["1024x1024", "1024x1536", "1536x1024"])
    .default("1024x1536"),
});

export const serverEnv = serverEnvSchema.parse({
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || undefined,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || undefined,
  ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || undefined,
  BUFFER_CLIENT_ID: process.env.BUFFER_CLIENT_ID || undefined,
  BUFFER_CLIENT_SECRET: process.env.BUFFER_CLIENT_SECRET || undefined,
  BUFFER_REDIRECT_URI: process.env.BUFFER_REDIRECT_URI || undefined,
  GENERATION_MODEL: process.env.GENERATION_MODEL || undefined,
  GENERATION_QUALITY: process.env.GENERATION_QUALITY || undefined,
  GENERATION_INPUT_FIDELITY: process.env.GENERATION_INPUT_FIDELITY || undefined,
  GENERATION_IMAGE_SIZE: process.env.GENERATION_IMAGE_SIZE || undefined,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
