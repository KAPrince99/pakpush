import type {
  LibraryFlatLayItem,
  LibraryImageReferenceItem,
  LibraryModelItem,
  LibraryOnModelItem,
  LibraryTryOnItem,
} from "@/features/library/types";

export const LIBRARY_CREATED_AT = "2026-10-30T12:00:00.000Z";

export function createLibraryTryOnItem(
  overrides: Partial<LibraryTryOnItem> = {},
): LibraryTryOnItem {
  return {
    kind: "try-on",
    id: "123bc8cc-d878-43ec-8b1f-d7c137f9a856",
    createdAt: LIBRARY_CREATED_AT,
    outputUrl: "https://example.com/try-on.jpg",
    generation: {
      id: "123bc8cc-d878-43ec-8b1f-d7c137f9a856",
      status: "completed",
      outputUrl: "https://example.com/try-on.jpg",
      error: null,
      productRef: "custom",
      productImageUrl: "https://example.com/product.jpg",
      modelSource: "preset",
      modelRef: "amani",
      modelImageUrl: "/models/Amani.png",
      clothingImageUrl: null,
    },
    ...overrides,
  };
}

export function createLibraryModelItem(
  overrides: Partial<LibraryModelItem> = {},
): LibraryModelItem {
  return {
    kind: "model",
    id: "223bc8cc-d878-43ec-8b1f-d7c137f9a856",
    createdAt: LIBRARY_CREATED_AT,
    outputUrl: "https://example.com/portrait.jpg",
    sourceImageUrl: "https://example.com/source.jpg",
    generation: {
      id: "223bc8cc-d878-43ec-8b1f-d7c137f9a856",
      status: "completed",
      outputUrl: "https://example.com/portrait.jpg",
      error: null,
      sourceImageUrl: "https://example.com/source.jpg",
    },
    ...overrides,
  };
}

export function createLibraryImageReferenceItem(
  overrides: Partial<LibraryImageReferenceItem> = {},
): LibraryImageReferenceItem {
  return {
    kind: "image-reference",
    id: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
    createdAt: LIBRARY_CREATED_AT,
    outputUrl: "https://cdn.example.com/result.jpg",
    referenceImageUrl: "https://cdn.example.com/reference.jpg",
    generation: {
      id: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
      projectId: "923bc8cc-d878-43ec-8b1f-d7c137f9a856",
      status: "completed",
      stage: "saving",
      outputUrl: "https://cdn.example.com/result.jpg",
      error: null,
      errorCode: null,
      modelSource: "preset",
      modelRef: "amani",
      modelImageUrl: "/models/Amani.png",
      referenceImageUrl: "https://cdn.example.com/reference.jpg",
      topFrontUrl: "https://cdn.example.com/top-front.jpg",
      topBackUrl: "https://cdn.example.com/top-back.jpg",
      bottomFrontUrl: "https://cdn.example.com/bottom-front.jpg",
      bottomBackUrl: null,
    },
    ...overrides,
  };
}

export function createLibraryOnModelItem(
  overrides: Partial<LibraryOnModelItem> = {},
): LibraryOnModelItem {
  return {
    kind: "on-model",
    id: "a23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    createdAt: LIBRARY_CREATED_AT,
    outputUrl: "https://cdn.example.com/front.jpg",
    generation: {
      id: "a23bc8cc-d878-43ec-8b1f-d7c137f9a856",
      projectId: "923bc8cc-d878-43ec-8b1f-d7c137f9a856",
      status: "completed",
      stage: "saving",
      outputUrl: "https://cdn.example.com/front.jpg",
      outputBackUrl: "https://cdn.example.com/back.jpg",
      error: null,
      errorCode: null,
      outputChoice: "front_and_back",
      modelSource: "upload",
      modelRef: null,
      modelImageUrl: "https://cdn.example.com/model.jpg",
      topFrontUrl: "https://cdn.example.com/top-front.jpg",
      topBackUrl: null,
      bottomFrontUrl: "https://cdn.example.com/bottom-front.jpg",
      bottomBackUrl: "https://cdn.example.com/bottom-back.jpg",
    },
    ...overrides,
  };
}

export function createLibraryFlatLayItem(
  overrides: Partial<LibraryFlatLayItem> = {},
): LibraryFlatLayItem {
  return {
    kind: "flat-lay",
    id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    createdAt: LIBRARY_CREATED_AT,
    outputUrl: "https://cdn.example.com/flat-lay.jpg",
    generation: {
      id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
      projectId: "923bc8cc-d878-43ec-8b1f-d7c137f9a856",
      status: "completed",
      stage: "saving",
      outputUrl: "https://cdn.example.com/flat-lay.jpg",
      error: null,
      errorCode: null,
      productCategory: "clothing",
      productType: "short-sleeve shirt",
      topFrontUrl: "https://cdn.example.com/top-front.jpg",
      topBackUrl: "https://cdn.example.com/top-back.jpg",
      bottomFrontUrl: null,
      bottomBackUrl: null,
      outputMode: "single",
      productImageUrls: ["https://cdn.example.com/top-front.jpg"],
      batchId: null,
    },
    batchSize: 1,
    ...overrides,
  };
}
