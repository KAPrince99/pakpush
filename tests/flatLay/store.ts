import { beforeEach, describe, expect, it } from "vitest";
import { getFlatLayResultUrl } from "@/features/flat-lay/result-url";
import {
  selectCanGenerate,
  selectNeedsOutputChoice,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import type { FlatLayProductPhoto } from "@/features/flat-lay/types";
import { createUploadedPhoto } from "@/tests/imageReference/helpers/fixtures";

function createProductPhoto(name = "product.jpg"): FlatLayProductPhoto {
  return {
    ...createUploadedPhoto(name),
    id: crypto.randomUUID(),
    confirmed: true,
  };
}

describe("flat-lay store", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
  });

  it("requires a confirmed product photo to generate", () => {
    const store = useFlatLayStore.getState();

    expect(selectCanGenerate(store)).toBe(false);

    store.addProductPhotos([createProductPhoto("top.jpg")]);
    expect(selectCanGenerate(useFlatLayStore.getState())).toBe(true);
    expect(useFlatLayStore.getState().outputMode).toBe("single");
  });

  it("requires separate or combined when there are multiple photos", () => {
    const store = useFlatLayStore.getState();
    store.addProductPhotos([
      createProductPhoto("a.jpg"),
      createProductPhoto("b.jpg"),
    ]);

    const next = useFlatLayStore.getState();
    expect(selectNeedsOutputChoice(next)).toBe(true);
    expect(next.outputMode).toBeNull();
    expect(selectCanGenerate(next)).toBe(false);

    store.setOutputMode("combined");
    expect(selectCanGenerate(useFlatLayStore.getState())).toBe(true);
  });

  it("clears detection and resets mode rules when photos change", () => {
    const store = useFlatLayStore.getState();
    store.addProductPhotos([
      createProductPhoto("a.jpg"),
      createProductPhoto("b.jpg"),
    ]);
    store.setOutputMode("separate");
    store.setMultiDetection({
      compositionType: "outfit",
      products: [
        {
          category: "clothing",
          clothingSubtype: "tops",
          productType: "shirt",
          recommendedPresentation: "flat lay",
          confidence: 0.9,
          imageIndex: 0,
        },
        {
          category: "clothing",
          clothingSubtype: "bottoms",
          productType: "trousers",
          recommendedPresentation: "flat lay",
          confidence: 0.9,
          imageIndex: 1,
        },
      ],
    });

    const [first] = useFlatLayStore.getState().productPhotos;
    store.removeProductPhoto(first!.id);

    const next = useFlatLayStore.getState();
    expect(next.productPhotos).toHaveLength(1);
    expect(next.outputMode).toBe("single");
    expect(next.multiDetection).toBeNull();
  });

  it("resets the session on New project", () => {
    const store = useFlatLayStore.getState();

    store.addProductPhotos([createProductPhoto("top.jpg")]);
    store.setActiveGenerationId("gen-1");
    store.setActiveBatchId("batch-1");
    store.setChangePrompt("softer shadows");

    store.resetSession();

    const next = useFlatLayStore.getState();
    expect(next.productPhotos).toEqual([]);
    expect(next.activeGenerationId).toBeNull();
    expect(next.activeBatchId).toBeNull();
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

describe("flat-lay result url", () => {
  it("shows a completed photo and returns null when there is no output", () => {
    expect(
      getFlatLayResultUrl({
        status: "completed",
        isGenerating: false,
        outputUrl: "https://example.com/flat-lay.jpg",
      }),
    ).toBe("https://example.com/flat-lay.jpg");

    // A failed generation has no output; the hook derives status so that
    // "failed" only occurs when nothing completed.
    expect(
      getFlatLayResultUrl({
        status: "failed",
        isGenerating: false,
        outputUrl: null,
      }),
    ).toBeNull();
  });
});
