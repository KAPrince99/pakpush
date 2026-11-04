import { beforeEach, describe, expect, it } from "vitest";
import { getFlatLayResultUrl } from "@/features/flat-lay/result-url";
import {
  selectCanGenerate,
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

  it("resets the session on New project", () => {
    const store = useFlatLayStore.getState();

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.setActiveGenerationId("gen-1");
    store.setChangePrompt("softer shadows");

    store.resetSession();

    const next = useFlatLayStore.getState();
    expect(next.top.front).toBeNull();
    expect(next.activeGenerationId).toBeNull();
    expect(next.changePrompt).toBe("");
    expect(selectCanGenerate(next)).toBe(false);
    expect("outputUrl" in next).toBe(false);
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

describe("flat-lay result url", () => {
  it("shows a completed photo and hides a failed one", () => {
    expect(
      getFlatLayResultUrl({
        status: "completed",
        isGenerating: false,
        outputUrl: "https://example.com/flat-lay.jpg",
      }),
    ).toBe("https://example.com/flat-lay.jpg");

    expect(
      getFlatLayResultUrl({
        status: "failed",
        isGenerating: false,
        outputUrl: "https://example.com/flat-lay.jpg",
      }),
    ).toBeNull();
  });
});
