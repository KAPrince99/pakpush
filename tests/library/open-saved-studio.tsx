import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { useOpenFlatLay } from "@/hooks/flat-lay-generations/use-open-flat-lay";
import { useOpenImageReference } from "@/hooks/image-reference-generations/use-open-image-reference";
import { useOpenOnModel } from "@/hooks/on-model-generations/use-open-on-model";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";

const push = vi.hoisted(() => vi.fn());
const getProjectNameQuery = vi.hoisted(() => vi.fn(async () => "Studio look"));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/server/queries/projects/get-project-name", () => ({
  getProjectNameQuery,
}));

const imageReferenceGeneration: ImageReferenceGeneration = {
  id: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
  user_id: "user-1",
  project_id: "923bc8cc-d878-43ec-8b1f-d7c137f9a856",
  reference_image_url: "https://cdn.example.com/reference.jpg",
  model_ref: "amani",
  model_source: "preset",
  model_image_url: "/models/Amani.png",
  top_front_url: "https://cdn.example.com/top-front.jpg",
  top_back_url: "https://cdn.example.com/top-back.jpg",
  bottom_front_url: "https://cdn.example.com/bottom-front.jpg",
  bottom_back_url: null,
  status: "completed",
  stage: "saving",
  output_url: "https://cdn.example.com/result.jpg",
  error: null,
  error_code: null,
  created_at: "2026-10-30T12:00:00.000Z",
  updated_at: "2026-10-30T12:00:00.000Z",
  completed_at: "2026-10-30T12:00:00.000Z",
};

const onModelGeneration: OnModelGeneration = {
  id: "a23bc8cc-d878-43ec-8b1f-d7c137f9a856",
  user_id: "user-1",
  project_id: "923bc8cc-d878-43ec-8b1f-d7c137f9a856",
  model_ref: null,
  model_source: "upload",
  model_image_url: "https://cdn.example.com/model.jpg",
  top_front_url: "https://cdn.example.com/top-front.jpg",
  top_back_url: null,
  bottom_front_url: "https://cdn.example.com/bottom-front.jpg",
  bottom_back_url: "https://cdn.example.com/bottom-back.jpg",
  status: "completed",
  stage: "saving",
  output_url: "https://cdn.example.com/front.jpg",
  output_back_url: "https://cdn.example.com/back.jpg",
  output_choice: "front_and_back",
  error: null,
  error_code: null,
  created_at: "2026-10-30T12:00:00.000Z",
  updated_at: "2026-10-30T12:00:00.000Z",
  completed_at: "2026-10-30T12:00:00.000Z",
};

const flatLayGeneration: FlatLayGeneration = {
  id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
  user_id: "user-1",
  project_id: "923bc8cc-d878-43ec-8b1f-d7c137f9a856",
  top_front_url: "https://cdn.example.com/top-front.jpg",
  top_back_url: "https://cdn.example.com/top-back.jpg",
  bottom_front_url: null,
  bottom_back_url: null,
  status: "completed",
  stage: "saving",
  output_url: "https://cdn.example.com/flat-lay.jpg",
  error: null,
  error_code: null,
  product_category: "clothing",
  product_type: "short-sleeve shirt",
  recommended_presentation: "neatly arranged flat lay",
  detection_confidence: 0.92,
  detection_json: null,
  created_at: "2026-10-30T12:00:00.000Z",
  updated_at: "2026-10-30T12:00:00.000Z",
  completed_at: "2026-10-30T12:00:00.000Z",
};

describe("open a saved studio", () => {
  beforeEach(() => {
    push.mockReset();
    getProjectNameQuery.mockReset();
    getProjectNameQuery.mockResolvedValue("Studio look");
    useImageReferenceStore.getState().resetSession();
    useOnModelStore.getState().resetSession();
    useFlatLayStore.getState().resetSession();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["photo"], { type: "image/jpeg" }),
      })),
    );
  });

  it("opens Image Reference with the saved photos, selections, and result", async () => {
    const { result } = renderHook(() => useOpenImageReference());

    await act(async () => {
      await result.current.openImageReference(imageReferenceGeneration);
    });

    const studio = useImageReferenceStore.getState();

    expect(push).toHaveBeenCalledWith("/image-reference");
    expect(studio.view).toBe("results");
    expect(studio.outputUrl).toBe("https://cdn.example.com/result.jpg");
    expect(studio.reference?.previewUrl).toBe("https://cdn.example.com/reference.jpg");
    expect(studio.selectedModelId).toBe("amani");
    expect(studio.top.front?.previewUrl).toBe("https://cdn.example.com/top-front.jpg");
    expect(studio.top.front?.confirmed).toBe(true);
    expect(studio.top.back?.previewUrl).toBe("https://cdn.example.com/top-back.jpg");
    expect(studio.bottom.front?.previewUrl).toBe("https://cdn.example.com/bottom-front.jpg");
    expect(studio.bottom.back).toBeNull();
    expect(studio.projectId).toBe(imageReferenceGeneration.project_id);
    expect(studio.projectName).toBe("Studio look");
    expect(studio.activeGenerationId).toBe(imageReferenceGeneration.id);
    expect(studio.hasGeneratedResult).toBe(true);
  });

  it("opens On-Model with the saved photos, selections, and both results", async () => {
    const { result } = renderHook(() => useOpenOnModel());

    await act(async () => {
      await result.current.openOnModel(onModelGeneration);
    });

    const studio = useOnModelStore.getState();

    expect(push).toHaveBeenCalledWith("/on-model");
    expect(studio.outputUrl).toBe("https://cdn.example.com/front.jpg");
    expect(studio.outputBackUrl).toBe("https://cdn.example.com/back.jpg");
    expect(studio.generationStatus).toBe("completed");
    expect(studio.uploadedModel?.previewUrl).toBe("https://cdn.example.com/model.jpg");
    expect(studio.selectedModelId).toBeNull();
    expect(studio.top.front?.confirmed).toBe(true);
    expect(studio.bottom.back?.previewUrl).toBe("https://cdn.example.com/bottom-back.jpg");
    expect(studio.outputChoice).toBe("front_and_back");
    expect(studio.projectName).toBe("Studio look");
    expect(studio.activeGenerationId).toBe(onModelGeneration.id);
  });

  it("opens Flat Lay with the saved photos and result", async () => {
    const { result } = renderHook(() => useOpenFlatLay());

    await act(async () => {
      await result.current.openFlatLay(flatLayGeneration);
    });

    const studio = useFlatLayStore.getState();

    expect(push).toHaveBeenCalledWith("/flat-lay");
    expect(studio.outputUrl).toBe("https://cdn.example.com/flat-lay.jpg");
    expect(studio.generationStatus).toBe("completed");
    expect(studio.top.front?.previewUrl).toBe("https://cdn.example.com/top-front.jpg");
    expect(studio.top.front?.confirmed).toBe(true);
    expect(studio.top.back?.previewUrl).toBe("https://cdn.example.com/top-back.jpg");
    expect(studio.bottom.front).toBeNull();
    expect(studio.projectName).toBe("Studio look");
    expect(studio.activeGenerationId).toBe(flatLayGeneration.id);
    expect(studio.hasGeneratedResult).toBe(true);
  });
});
