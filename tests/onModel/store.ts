import { beforeEach, describe, expect, it } from "vitest";
import {
  selectCanGenerate,
  selectHasActiveModel,
  selectResultUrl,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

describe("on-model store", () => {
  beforeEach(() => {
    useOnModelStore.getState().resetSession();
  });

  it("requires a model plus a top front and a bottom front", () => {
    const store = useOnModelStore.getState();

    expect(selectCanGenerate(store)).toBe(false);

    store.setSelectedModelId("amani");
    expect(selectCanGenerate(useOnModelStore.getState())).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    expect(selectCanGenerate(useOnModelStore.getState())).toBe(false);
    expect(useOnModelStore.getState().top.front?.confirmed).toBe(true);

    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    expect(selectCanGenerate(useOnModelStore.getState())).toBe(true);
  });

  it("clears a catalog model when that model is chosen again", () => {
    const store = useOnModelStore.getState();

    store.setSelectedModelId("amani");
    store.setSelectedModelId("amani");

    const next = useOnModelStore.getState();
    expect(next.selectedModelId).toBeNull();
    expect(selectHasActiveModel(next)).toBe(false);
  });

  it("keeps Edit state until New project", () => {
    const store = useOnModelStore.getState();

    store.setSelectedModelId("amani");
    store.setGenerationStatus("completed");
    store.setOutputUrl("https://example.com/look.jpg");
    useOnModelStore.setState({ hasGeneratedResult: true });

    expect(selectResultUrl(useOnModelStore.getState())).toBe(
      "https://example.com/look.jpg",
    );

    store.resetSession();

    const next = useOnModelStore.getState();
    expect(next.hasGeneratedResult).toBe(false);
    expect(next.outputUrl).toBeNull();
    expect(next.selectedModelId).toBeNull();
    expect(selectResultUrl(next)).toBeNull();
  });

  it("shows a completed remote photo and keeps Edit after a later failure", () => {
    const store = useOnModelStore.getState();

    store.setSelectedModelId("amani");
    store.applyRemoteGeneration({
      status: "completed",
      stage: "saving",
      output_url: "https://example.com/look.jpg",
    });

    expect(selectResultUrl(useOnModelStore.getState())).toBe(
      "https://example.com/look.jpg",
    );
    expect(useOnModelStore.getState().hasGeneratedResult).toBe(true);

    store.failGeneration("Unable to generate image.");

    const failed = useOnModelStore.getState();
    expect(failed.generationStatus).toBe("failed");
    expect(failed.hasGeneratedResult).toBe(true);
    expect(selectResultUrl(failed)).toBeNull();
  });

  it("records the settings section without a studio view", () => {
    const store = useOnModelStore.getState();

    store.editSettingsSection("top");

    const next = useOnModelStore.getState();
    expect(next.editorPanel).toBe("settings");
    expect(next.settingsSection).toBe("top");
    expect(next.settingsScrollId).toBe(1);
    expect("view" in next).toBe(false);
  });
});
