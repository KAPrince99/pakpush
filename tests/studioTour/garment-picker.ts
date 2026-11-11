import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openImageReferenceGarmentPicker } from "@/features/image-reference/open-garment-picker";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { openOnModelGarmentPicker } from "@/features/on-model/open-garment-picker";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { imageReferenceTourStorage } from "@/features/studio-tour/image-reference/storage";
import { onModelTourStorage } from "@/features/studio-tour/on-model/storage";

describe("openOnModelGarmentPicker", () => {
  beforeEach(() => {
    useOnModelStore.getState().resetSession();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens the simple upload sheet on first visit", () => {
    vi.spyOn(onModelTourStorage, "isDismissed").mockReturnValue(false);

    openOnModelGarmentPicker("top");

    expect(useOnModelStore.getState().garmentUploadSheetKind).toBe("top");
    expect(useOnModelStore.getState().garmentSheetKind).toBeNull();
  });

  it("opens the Front/Back garment sheet on return visits", () => {
    vi.spyOn(onModelTourStorage, "isDismissed").mockReturnValue(true);

    openOnModelGarmentPicker("bottom");

    expect(useOnModelStore.getState().garmentSheetKind).toBe("bottom");
    expect(useOnModelStore.getState().garmentUploadSheetKind).toBeNull();
  });
});

describe("openImageReferenceGarmentPicker", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens the simple upload sheet on first visit", () => {
    vi.spyOn(imageReferenceTourStorage, "isDismissed").mockReturnValue(false);

    openImageReferenceGarmentPicker("top");

    expect(useImageReferenceStore.getState().garmentUploadSheetKind).toBe(
      "top",
    );
    expect(useImageReferenceStore.getState().garmentSheetKind).toBeNull();
  });

  it("opens the Front/Back garment sheet on return visits", () => {
    vi.spyOn(imageReferenceTourStorage, "isDismissed").mockReturnValue(true);

    openImageReferenceGarmentPicker("bottom");

    expect(useImageReferenceStore.getState().garmentSheetKind).toBe("bottom");
    expect(useImageReferenceStore.getState().garmentUploadSheetKind).toBeNull();
  });
});
