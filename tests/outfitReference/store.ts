import { beforeEach, describe, expect, it } from "vitest";
import {
  selectCanGenerate,
  selectHasActiveModel,
  useOutfitReferenceStore,
} from "@/features/outfit-reference/store/outfit-reference-store";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/outfitReference/helpers/fixtures";

function canGenerate() {
  return selectCanGenerate(useOutfitReferenceStore.getState());
}

describe("outfit reference store", () => {
  beforeEach(() => {
    useOutfitReferenceStore.getState().resetSession();
  });

  it("blocks generate until a reference photo and a confirmed garment exist", () => {
    const store = useOutfitReferenceStore.getState();

    expect(canGenerate()).toBe(false);

    store.setReference(createUploadedPhoto("reference.jpg"));
    expect(canGenerate()).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    expect(canGenerate()).toBe(false);

    store.confirmGarment("top");
    expect(canGenerate()).toBe(true);
  });

  it("allows generate with only a confirmed bottom", () => {
    const store = useOutfitReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    store.confirmGarment("bottom");

    expect(canGenerate()).toBe(true);
    expect(selectHasActiveModel(useOutfitReferenceStore.getState())).toBe(
      false,
    );
  });

  it("ignores a garment back until the matching front is confirmed", () => {
    const store = useOutfitReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    expect(canGenerate()).toBe(false);

    store.confirmGarment("top");
    expect(canGenerate()).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top-front.jpg"));
    expect(canGenerate()).toBe(false);

    store.confirmGarment("top");
    expect(canGenerate()).toBe(true);
    expect(useOutfitReferenceStore.getState().top.back?.fileName).toBe(
      "top-back.jpg",
    );
  });

  it("clears an uploaded model when a catalog model is chosen", () => {
    const store = useOutfitReferenceStore.getState();

    store.setUploadedModel(createUploadedPhoto("custom-model.jpg"));
    expect(selectHasActiveModel(useOutfitReferenceStore.getState())).toBe(true);

    store.setSelectedModelId("amani");

    const next = useOutfitReferenceStore.getState();
    expect(next.selectedModelId).toBe("amani");
    expect(next.uploadedModel).toBeNull();
  });

  it("clears a catalog model when a model photo is uploaded", () => {
    const store = useOutfitReferenceStore.getState();

    store.setSelectedModelId("sade");
    store.setUploadedModel(createUploadedPhoto("custom-model.jpg"));

    const next = useOutfitReferenceStore.getState();
    expect(next.uploadedModel?.fileName).toBe("custom-model.jpg");
    expect(next.selectedModelId).toBeNull();
  });

  it("resets the whole session on new project", () => {
    const store = useOutfitReferenceStore.getState();

    store.setView("results");
    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setSelectedModelId("ayo");
    store.setGarmentFront("top", createUploadedGarment("top.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg", true));
    store.setActiveGenerationId("11111111-1111-1111-1111-111111111111");
    store.setOutputUrl("https://example.com/out.webp");
    store.setChangePrompt("keep the lighting");

    store.resetSession();

    const next = useOutfitReferenceStore.getState();
    expect(next.view).toBe("studio");
    expect(next.reference).toBeNull();
    expect(next.selectedModelId).toBeNull();
    expect(next.uploadedModel).toBeNull();
    expect(next.top).toEqual({ front: null, back: null });
    expect(next.bottom).toEqual({ front: null, back: null });
    expect(next.activeGenerationId).toBeNull();
    expect(next.outputUrl).toBeNull();
    expect(next.changePrompt).toBe("");
    expect(canGenerate()).toBe(false);
  });

  it("allows a custom model with both front and back garment images", () => {
    const store = useOutfitReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setUploadedModel(createUploadedPhoto("custom-model.jpg"));
    store.setGarmentFront("top", createUploadedGarment("printed-top.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("printed-top-back.jpg"));

    expect(canGenerate()).toBe(true);
    expect(selectHasActiveModel(useOutfitReferenceStore.getState())).toBe(true);
    expect(useOutfitReferenceStore.getState().top.back?.fileName).toBe(
      "printed-top-back.jpg",
    );
  });

  it("allows no custom model with only a front garment image", () => {
    const store = useOutfitReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentFront("top", createUploadedGarment("top.jpg", true));

    expect(canGenerate()).toBe(true);
    expect(selectHasActiveModel(useOutfitReferenceStore.getState())).toBe(
      false,
    );
    expect(useOutfitReferenceStore.getState().top.back).toBeNull();
  });

  it("allows a reference photo with both top and bottom replacements", () => {
    const store = useOutfitReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentFront("top", createUploadedGarment("top.jpg", true));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg", true));

    expect(canGenerate()).toBe(true);
    expect(useOutfitReferenceStore.getState().top.front?.confirmed).toBe(true);
    expect(useOutfitReferenceStore.getState().bottom.front?.confirmed).toBe(
      true,
    );
  });
});
