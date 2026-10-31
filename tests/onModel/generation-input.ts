import { describe, expect, it } from "vitest";
import { buildOnModelGenerationInput } from "@/features/on-model/generation-input";
import { createOnModelGenerationActionInputSchema } from "@/schemas/on-model/on-model-generation.schema";
import {
  createImageFile,
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

describe("on-model generation input", () => {
  it("requires a model and both fronts", () => {
    const top = { front: createUploadedGarment("top.jpg", true), back: null };
    const bottom = {
      front: createUploadedGarment("bottom.jpg", true),
      back: null,
    };

    expect(
      buildOnModelGenerationInput({
        selectedModelId: null,
        uploadedModel: null,
        top,
        bottom,
        projectName: "Look 1",
        projectId: null,
      }),
    ).toBeNull();

    const input = buildOnModelGenerationInput({
      selectedModelId: "amani",
      uploadedModel: null,
      top: {
        ...top,
        back: createUploadedPhoto("top-back.jpg"),
      },
      bottom,
      projectName: "Look 1",
      projectId: null,
    });

    expect(input?.modelSource).toBe("preset");
    expect(input?.modelRef).toBe("amani");
    expect(input?.topBackFile?.name).toBe("top-back.jpg");
  });

  it("rejects a preset without a model id", () => {
    const parsed = createOnModelGenerationActionInputSchema.safeParse({
      modelSource: "preset",
      topFrontFile: createImageFile("top.jpg"),
      bottomFrontFile: createImageFile("bottom.jpg"),
      projectName: "Look 1",
    });

    expect(parsed.success).toBe(false);
  });
});
