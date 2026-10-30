import { beforeEach, describe, expect, it } from "vitest";
import {
  selectCanGenerate,
  selectHasActiveModel,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

function canGenerate() {
  return selectCanGenerate(useImageReferenceStore.getState());
}

describe("image reference store", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
  });

  it("blocks generate until a reference photo and a garment front exist", () => {
    const store = useImageReferenceStore.getState();

    expect(canGenerate()).toBe(false);

    store.setReference(createUploadedPhoto("reference.jpg"));
    expect(canGenerate()).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    expect(canGenerate()).toBe(true);
    expect(useImageReferenceStore.getState().top.front?.confirmed).toBe(true);
  });

  it("allows generate with only a confirmed bottom", () => {
    const store = useImageReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));

    expect(canGenerate()).toBe(true);
    expect(selectHasActiveModel(useImageReferenceStore.getState())).toBe(
      false,
    );
  });

  it("ignores a garment back until the matching front is uploaded", () => {
    const store = useImageReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    expect(canGenerate()).toBe(false);

    store.confirmGarment("top");
    expect(canGenerate()).toBe(false);

    store.setGarmentFront("top", createUploadedGarment("top-front.jpg"));
    expect(canGenerate()).toBe(true);
    expect(useImageReferenceStore.getState().top.back?.fileName).toBe(
      "top-back.jpg",
    );
  });

  it("clears a catalog model when that model is chosen again", () => {
    const store = useImageReferenceStore.getState();

    store.setSelectedModelId("amani");
    expect(useImageReferenceStore.getState().selectedModelId).toBe("amani");

    store.setSelectedModelId("amani");

    const next = useImageReferenceStore.getState();
    expect(next.selectedModelId).toBeNull();
    expect(next.uploadedModel).toBeNull();
    expect(selectHasActiveModel(next)).toBe(false);
  });

  it("clears an uploaded model when a catalog model is chosen", () => {
    const store = useImageReferenceStore.getState();

    store.setUploadedModel(createUploadedPhoto("custom-model.jpg"));
    expect(selectHasActiveModel(useImageReferenceStore.getState())).toBe(true);

    store.setSelectedModelId("amani");

    const next = useImageReferenceStore.getState();
    expect(next.selectedModelId).toBe("amani");
    expect(next.uploadedModel).toBeNull();
  });

  it("clears a catalog model when a model photo is uploaded", () => {
    const store = useImageReferenceStore.getState();

    store.setSelectedModelId("sade");
    store.setUploadedModel(createUploadedPhoto("custom-model.jpg"));

    const next = useImageReferenceStore.getState();
    expect(next.uploadedModel?.fileName).toBe("custom-model.jpg");
    expect(next.selectedModelId).toBeNull();
  });

  it("resets the whole session on new project", () => {
    const store = useImageReferenceStore.getState();

    store.setView("results");
    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setSelectedModelId("ayo");
    store.setGarmentFront("top", createUploadedGarment("top.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg", true));
    store.setActiveGenerationId("11111111-1111-1111-1111-111111111111");
    store.setOutputUrl("https://example.com/out.webp");
    store.setChangePrompt("keep the lighting");
    store.setProjectName("Look 1");
    store.setProjectId("823bc8cc-d878-43ec-8b1f-d7c137f9a856");

    store.resetSession();

    const next = useImageReferenceStore.getState();
    expect(next.view).toBe("studio");
    expect(next.reference).toBeNull();
    expect(next.selectedModelId).toBeNull();
    expect(next.uploadedModel).toBeNull();
    expect(next.top).toEqual({ front: null, back: null });
    expect(next.bottom).toEqual({ front: null, back: null });
    expect(next.activeGenerationId).toBeNull();
    expect(next.outputUrl).toBeNull();
    expect(next.changePrompt).toBe("");
    expect(next.hasGeneratedResult).toBe(false);
    expect(next.editorPanel).toBe("result");
    expect(next.settingsSection).toBeNull();
    expect(next.projectName).toBe("Project Name");
    expect(next.projectId).toBeNull();
    expect(canGenerate()).toBe(false);
  });

  it("allows a custom model with both front and back garment images", () => {
    const store = useImageReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setUploadedModel(createUploadedPhoto("custom-model.jpg"));
    store.setGarmentFront("top", createUploadedGarment("printed-top.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("printed-top-back.jpg"));

    expect(canGenerate()).toBe(true);
    expect(selectHasActiveModel(useImageReferenceStore.getState())).toBe(true);
    expect(useImageReferenceStore.getState().top.back?.fileName).toBe(
      "printed-top-back.jpg",
    );
  });

  it("allows no custom model with only a front garment image", () => {
    const store = useImageReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentFront("top", createUploadedGarment("top.jpg", true));

    expect(canGenerate()).toBe(true);
    expect(selectHasActiveModel(useImageReferenceStore.getState())).toBe(
      false,
    );
    expect(useImageReferenceStore.getState().top.back).toBeNull();
  });

  it("uses the latest public library image as the mock result", () => {
    const store = useImageReferenceStore.getState();
    const latest =
      "https://cdn.example.com/generations/latest/output.webp";

    store.setMockOutputUrl(latest);
    store.completeMockGeneration();

    expect(useImageReferenceStore.getState().outputUrl).toBe(latest);
  });

  it("allows a reference photo with both top and bottom replacements", () => {
    const store = useImageReferenceStore.getState();

    store.setReference(createUploadedPhoto("reference.jpg"));
    store.setGarmentFront("top", createUploadedGarment("top.jpg", true));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg", true));

    expect(canGenerate()).toBe(true);
    expect(useImageReferenceStore.getState().top.front?.confirmed).toBe(true);
    expect(useImageReferenceStore.getState().bottom.front?.confirmed).toBe(
      true,
    );
  });
});
