import { describe, expect, it } from "vitest";
import { getLibraryDownloadFiles } from "@/features/library/utils";
import {
  createLibraryFlatLayItem,
  createLibraryImageReferenceItem,
  createLibraryOnModelItem,
} from "@/tests/library/helpers/fixtures";

describe("getLibraryDownloadFiles", () => {
  it("returns the cover image for Flat Lay and Image Reference", () => {
    const flatLay = createLibraryFlatLayItem();
    const imageReference = createLibraryImageReferenceItem();

    expect(getLibraryDownloadFiles(flatLay)).toEqual([
      {
        url: flatLay.outputUrl,
        filename: expect.stringContaining("flat-lay"),
      },
    ]);
    expect(getLibraryDownloadFiles(imageReference)).toEqual([
      {
        url: imageReference.outputUrl,
        filename: expect.stringContaining("image-reference"),
      },
    ]);
  });

  it("includes the back image for On-Model when present", () => {
    const onModel = createLibraryOnModelItem();

    expect(getLibraryDownloadFiles(onModel)).toEqual([
      {
        url: onModel.outputUrl,
        filename: expect.stringContaining("on-model"),
      },
      {
        url: onModel.generation.outputBackUrl,
        filename: expect.stringContaining("on-model-back"),
      },
    ]);
  });
});
