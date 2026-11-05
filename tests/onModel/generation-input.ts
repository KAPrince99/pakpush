import { describe, expect, it } from "vitest";
import { buildOnModelGenerationInput } from "@/features/on-model/generation-input";
import { createOnModelGenerationActionInputSchema } from "@/schemas/on-model/on-model-generation.schema";
import {
  createImageFile,
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

describe("on-model generation input", () => {
  it("requires a model and at least one garment photo", () => {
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
        generationNote: "",
        backgroundPreset: "ivory",
      }),
    ).toBeNull();

    const withTopOnly = buildOnModelGenerationInput({
      selectedModelId: "amani",
      uploadedModel: null,
      top,
      bottom: { front: null, back: null },
      projectName: "Look 1",
      projectId: null,
      outputChoice: "front",
      generationNote: "",
      backgroundPreset: "ivory",
    });

    expect(withTopOnly?.modelSource).toBe("preset");
    expect(withTopOnly?.topFrontFile?.name).toBe("top.jpg");
    expect(withTopOnly?.bottomFrontFile).toBeUndefined();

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
      generationNote: "keep the hem crisp",
      backgroundPreset: "soft_grey",
    });

    expect(input?.modelSource).toBe("preset");
    expect(input?.modelRef).toBe("amani");
    expect(input?.topBackFile?.name).toBe("top-back.jpg");
    expect(input?.outputChoice).toBe("front_and_back");
    expect(input?.generationNote).toBe("keep the hem crisp");
    expect(input?.backgroundPreset).toBe("soft_grey");
  });

  it("defaults a missing output choice to the front photo", () => {
    const parsed = createOnModelGenerationActionInputSchema.parse({
      modelSource: "preset",
      modelRef: "amani",
      topFrontFile: createImageFile("top.jpg"),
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

  it("rejects uploads with no garment photos", () => {
    const parsed = createOnModelGenerationActionInputSchema.safeParse({
      modelSource: "preset",
      modelRef: "amani",
      projectName: "Look 1",
    });

    expect(parsed.success).toBe(false);
  });
});
