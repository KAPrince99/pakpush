import { z } from "zod";
import {
  FLAT_LAY_GENERATION_ERROR_CODES,
  FLAT_LAY_GENERATION_STAGES,
  FLAT_LAY_SESSION_TITLE,
} from "@/features/flat-lay/constants";
import { GENERATION_STATUSES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  projectIdSchema,
  projectNameSchema,
} from "@/schemas/projects/project.schema";

export const flatLayGenerationIdSchema = z.string().uuid();

const optionalImageUrl = z.string().url().optional();

export const attachFlatLayGenerationAssetsSchema = z
  .object({
    topFrontUrl: z.string().url(),
    topBackUrl: optionalImageUrl,
    bottomFrontUrl: optionalImageUrl,
    bottomBackUrl: optionalImageUrl,
  })
  .superRefine((value, context) => {
    if (value.topBackUrl && !value.topFrontUrl) {
      context.addIssue({
        code: "custom",
        path: ["topBackUrl"],
        message: "A top back requires a top front.",
      });
    }

    if (value.bottomBackUrl && !value.bottomFrontUrl) {
      context.addIssue({
        code: "custom",
        path: ["bottomBackUrl"],
        message: "A bottom back requires a bottom front.",
      });
    }

    if (value.bottomFrontUrl && !value.topFrontUrl) {
      // v1 always requires top front; bottoms are forward-compat only.
      context.addIssue({
        code: "custom",
        path: ["topFrontUrl"],
        message: "A top front is required.",
      });
    }
  });

export type AttachFlatLayGenerationAssetsInput = z.infer<
  typeof attachFlatLayGenerationAssetsSchema
>;

export const setFlatLayGenerationStageSchema = z.object({
  status: z.enum(GENERATION_STATUSES),
  stage: z.enum(FLAT_LAY_GENERATION_STAGES),
});

export const markFlatLayGenerationFailedSchema = z.object({
  generationId: flatLayGenerationIdSchema,
  error: z.string().min(1),
  errorCode: z.enum(FLAT_LAY_GENERATION_ERROR_CODES),
});

export const createFlatLayGenerationActionInputSchema = z
  .object({
    topFrontFile: modelUploadSchema,
    topBackFile: modelUploadSchema.optional(),
    bottomFrontFile: modelUploadSchema.optional(),
    bottomBackFile: modelUploadSchema.optional(),
    projectName: projectNameSchema.default(FLAT_LAY_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
  })
  .superRefine((value, context) => {
    if (value.topBackFile && !value.topFrontFile) {
      context.addIssue({
        code: "custom",
        path: ["topBackFile"],
        message: "A top back requires a top front.",
      });
    }

    if (value.bottomBackFile && !value.bottomFrontFile) {
      context.addIssue({
        code: "custom",
        path: ["bottomBackFile"],
        message: "A bottom back requires a bottom front.",
      });
    }
  });

export type CreateFlatLayGenerationActionInput = z.infer<
  typeof createFlatLayGenerationActionInputSchema
>;
