import { beforeEach, describe, expect, it } from "vitest";
import {
  getOnModelResultUrl,
  getOnModelShowGeneratedViews,
} from "@/features/on-model/result-url";
import {
  selectCanGenerate,
  selectHasActiveModel,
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

  it("requires a model plus at least one garment photo", () => {
    const store = useOnModelStore.getState();

    expect(selectCanGenerate(store)).toBe(false);

    store.setSelectedModelId("amani");
    expect(selectCanGenerate(useOnModelStore.getState())).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    expect(selectCanGenerate(useOnModelStore.getState())).toBe(true);
    expect(useOnModelStore.getState().top.front?.confirmed).toBe(true);

    store.clearGarmentFront("top");
    store.setGarmentBack("bottom", createUploadedPhoto("bottom-back.jpg"));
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

  it("clears the session ids on New project", () => {
    const store = useOnModelStore.getState();

    store.setSelectedModelId("amani");
    store.setActiveGenerationId("gen-1");
    store.setProjectId("project-1");

    store.resetSession();

    const next = useOnModelStore.getState();
    expect(next.selectedModelId).toBeNull();
    expect(next.activeGenerationId).toBeNull();
    expect(next.projectId).toBeNull();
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

  it("restores a saved session without server outputs", () => {
    useOnModelStore.getState().restoreSavedSession({
      selectedModelId: "amani",
      uploadedModel: null,
      top: {
        front: { ...createUploadedGarment("top.jpg"), confirmed: true },
        back: createUploadedPhoto("top-back.jpg"),
      },
      bottom: {
        front: { ...createUploadedGarment("bottom.jpg"), confirmed: true },
        back: null,
      },
      outputChoice: "front_and_back",
      projectId: "project-1",
      projectName: "Studio look",
      generationId: "gen-1",
    });

    const next = useOnModelStore.getState();
    expect(next.selectedModelId).toBe("amani");
    expect(next.activeGenerationId).toBe("gen-1");
    expect(next.projectName).toBe("Studio look");
    expect(next.outputChoice).toBe("front_and_back");
    expect(next.editorPanel).toBe("result");
    expect("outputUrl" in next).toBe(false);
  });
});

describe("on-model result url", () => {
  it("keeps the front photo visible while the back photo is still generating", () => {
    const state = {
      status: "processing" as const,
      isGenerating: true,
      resultView: "front" as const,
      outputUrl: "https://example.com/front.jpg",
      outputBackUrl: null,
      outputChoice: "front_and_back" as const,
    };

    expect(getOnModelResultUrl(state)).toBe("https://example.com/front.jpg");
    expect(getOnModelShowGeneratedViews(state)).toBe(true);
  });

  it("shows the back photo when that view is selected", () => {
    const state = {
      status: "completed" as const,
      isGenerating: false,
      resultView: "back" as const,
      outputUrl: "https://example.com/front.jpg",
      outputBackUrl: "https://example.com/back.jpg",
      outputChoice: "front_and_back" as const,
    };

    expect(getOnModelResultUrl(state)).toBe("https://example.com/back.jpg");
    expect(getOnModelShowGeneratedViews(state)).toBe(true);
  });

  it("keeps a saved front photo visible after a partial front-and-back failure", () => {
    const state = {
      status: "failed" as const,
      isGenerating: false,
      resultView: "front" as const,
      outputUrl: "https://example.com/front.jpg",
      outputBackUrl: null,
      outputChoice: "front_and_back" as const,
    };

    expect(getOnModelResultUrl(state)).toBe("https://example.com/front.jpg");
    expect(getOnModelShowGeneratedViews(state)).toBe(true);
  });
});
