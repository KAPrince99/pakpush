import { z } from "zod";
import { getRejectedClothingUploadMessage } from "@/features/studio/clothing-guardrails";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";

export const clothingUploadSchema = modelUploadSchema.superRefine(
  (file, ctx) => {
    const message = getRejectedClothingUploadMessage(file.name);

    if (message) {
      ctx.addIssue({
        code: "custom",
        message,
      });
    }
  },
);
