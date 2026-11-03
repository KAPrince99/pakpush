import { beforeEach, describe, expect, it } from "vitest";
import {
  selectCanGenerate,
  selectResultUrl,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

describe("flat-lay store", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
  });

  it("requires a confirmed top front to generate", () => {
    const store = useFlatLayStore.getState();

    expect(selectCanGenerate(store)).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    expect(selectCanGenerate(useFlatLayStore.getState())).toBe(true);
    expect(useFlatLayStore.getState().top.front?.confirmed).toBe(true);
  });

  it("does not require a bottom for v1", () => {
    useFlatLayStore
      .getState()
      .setGarmentFront("top", createUploadedGarment("top.jpg"));

    expect(selectCanGenerate(useFlatLayStore.getState())).toBe(true);
    expect(useFlatLayStore.getState().bottom.front).toBeNull();
  });

  it("stores an optional top back", () => {
    const store = useFlatLayStore.getState();

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));

    expect(useFlatLayStore.getState().top.back?.fileName).toBe("top-back.jpg");

    store.clearGarmentBack("top");
    expect(useFlatLayStore.getState().top.back).toBeNull();
    expect(selectCanGenerate(useFlatLayStore.getState())).toBe(true);
  });

  it("shows a completed remote photo and clears the result URL after failure", () => {
    const store = useFlatLayStore.getState();

    store.applyRemoteGeneration({
      status: "completed",
      stage: "saving",
      output_url: "https://example.com/flat-lay.jpg",
    });

    expect(selectResultUrl(useFlatLayStore.getState())).toBe(
      "https://example.com/flat-lay.jpg",
    );
    expect(useFlatLayStore.getState().hasGeneratedResult).toBe(true);

    store.failGeneration("Unable to generate image.");

    const failed = useFlatLayStore.getState();
    expect(failed.generationStatus).toBe("failed");
    expect(failed.hasGeneratedResult).toBe(true);
    expect(selectResultUrl(failed)).toBeNull();
  });

  it("stores detection fields while processing and clears them on restart", () => {
    const store = useFlatLayStore.getState();

    store.applyRemoteGeneration({
      status: "processing",
      stage: "generating",
      output_url: null,
      product_category: "clothing",
      product_type: "dry jeans",
    });

    expect(useFlatLayStore.getState().productCategory).toBe("clothing");
    expect(useFlatLayStore.getState().productType).toBe("dry jeans");

    store.markGenerationStarted();

    expect(useFlatLayStore.getState().productCategory).toBeNull();
    expect(useFlatLayStore.getState().productType).toBeNull();
  });

  it("resets the session on New project", () => {
    const store = useFlatLayStore.getState();

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.applyRemoteGeneration({
      status: "completed",
      stage: "saving",
      output_url: "https://example.com/flat-lay.jpg",
    });
    store.setChangePrompt("softer shadows");

    store.resetSession();

    const next = useFlatLayStore.getState();
    expect(next.top.front).toBeNull();
    expect(next.outputUrl).toBeNull();
    expect(next.hasGeneratedResult).toBe(false);
    expect(next.changePrompt).toBe("");
    expect(selectCanGenerate(next)).toBe(false);
  });

  it("records the settings section without a studio view", () => {
    const store = useFlatLayStore.getState();

    store.editSettingsSection("product");

    const next = useFlatLayStore.getState();
    expect(next.editorPanel).toBe("settings");
    expect(next.settingsSection).toBe("product");
    expect(next.settingsScrollId).toBe(1);
    expect("view" in next).toBe(false);
  });
});
