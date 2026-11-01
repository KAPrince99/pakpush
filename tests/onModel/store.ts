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

  it("defaults to a front photo and resets that choice with New project", () => {
    const store = useOnModelStore.getState();

    expect(store.outputChoice).toBe("front");

    store.setSelectedModelId("amani");
    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    store.setOutputChoice("front_and_back");

    expect(selectCanGenerate(useOnModelStore.getState())).toBe(true);
    expect(useOnModelStore.getState().outputChoice).toBe("front_and_back");

    useOnModelStore.getState().setChangePrompt("warmer light");
    useOnModelStore.getState().resetSession();
    expect(useOnModelStore.getState().outputChoice).toBe("front");
    expect(useOnModelStore.getState().changePrompt).toBe("");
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

  it("keeps the front photo visible while the back photo is still generating", () => {
    useOnModelStore.setState({ outputChoice: "front_and_back" });
    useOnModelStore.getState().applyRemoteGeneration({
      status: "processing",
      stage: "generating",
      output_url: "https://example.com/front.jpg",
      output_back_url: null,
    });

    const next = useOnModelStore.getState();
    expect(next.generationStatus).toBe("processing");
    expect(next.outputUrl).toBe("https://example.com/front.jpg");
    expect(next.outputBackUrl).toBeNull();
    expect(selectResultUrl(next)).toBe("https://example.com/front.jpg");
  });

  it("shows the back photo when that view is selected", () => {
    const store = useOnModelStore.getState();

    store.applyRemoteGeneration({
      status: "completed",
      stage: "saving",
      output_url: "https://example.com/front.jpg",
      output_back_url: "https://example.com/back.jpg",
    });

    expect(selectResultUrl(useOnModelStore.getState())).toBe(
      "https://example.com/front.jpg",
    );

    useOnModelStore.getState().setResultView("back");
    expect(selectResultUrl(useOnModelStore.getState())).toBe(
      "https://example.com/back.jpg",
    );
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
