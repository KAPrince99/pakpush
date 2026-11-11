import { describe, expect, it } from "vitest";
import {
  getOnModelBackgroundScene,
  ON_MODEL_BACKGROUND_SCENES,
} from "@/features/on-model/background-scenes";
import { buildOnModelRequest } from "@/lib/ai/on-model/prompts/front";

const promptInput = {
  modelImageUrl: "https://cdn.example.com/model.jpg",
  topFrontUrl: "https://cdn.example.com/top.jpg",
};

describe("On-Model background scenes", () => {
  it("registers eight curated scenes", () => {
    expect(ON_MODEL_BACKGROUND_SCENES).toHaveLength(8);
    expect(getOnModelBackgroundScene("yellow-lamp")?.imageSrc).toBe(
      "/studio/backgrounds/on-model/yellow-lamp.jpg",
    );
    expect(getOnModelBackgroundScene("missing")).toBeNull();
  });

  it("appends a scene reference image and scene prompt language", () => {
    const request = buildOnModelRequest(promptInput, {
      backgroundSceneId: "corrugated-yard",
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "model",
      "topFront",
      "background",
    ]);
    expect(request.images.at(-1)?.url).toBe(
      "/studio/backgrounds/on-model/corrugated-yard.jpg",
    );
    expect(request.prompt).toContain("environment shown in the third image");
    expect(request.prompt).not.toContain("studio cyclorama");
  });

  it("keeps plain studio cyclorama language without a scene", () => {
    const request = buildOnModelRequest(promptInput, {
      backgroundPreset: "ivory",
    });

    expect(request.images.every((image) => image.role !== "background")).toBe(
      true,
    );
    expect(request.prompt).toContain("studio cyclorama");
    expect(request.prompt).toContain("warm ivory-cream");
  });
});
