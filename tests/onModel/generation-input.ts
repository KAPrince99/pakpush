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
        outputChoice: "front",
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
      outputChoice: "front_and_back",
    });

    expect(input?.modelSource).toBe("preset");
    expect(input?.modelRef).toBe("amani");
    expect(input?.topBackFile?.name).toBe("top-back.jpg");
    expect(input?.outputChoice).toBe("front_and_back");
  });

  it("defaults a missing output choice to the front photo", () => {
    const parsed = createOnModelGenerationActionInputSchema.parse({
      modelSource: "preset",
      modelRef: "amani",
      topFrontFile: createImageFile("top.jpg"),
      bottomFrontFile: createImageFile("bottom.jpg"),
      projectName: "Look 1",
    });

    expect(parsed.outputChoice).toBe("front");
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
