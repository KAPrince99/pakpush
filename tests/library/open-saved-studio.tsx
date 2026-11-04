import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { useOpenFlatLay } from "@/hooks/flat-lay-generations/use-open-flat-lay";
import { useOpenImageReference } from "@/hooks/image-reference-generations/use-open-image-reference";
import { useOpenOnModel } from "@/hooks/on-model-generations/use-open-on-model";
import {
  createLibraryFlatLayItem,
  createLibraryImageReferenceItem,
  createLibraryOnModelItem,
} from "@/tests/library/helpers/fixtures";

const push = vi.hoisted(() => vi.fn());
const getProjectNameQuery = vi.hoisted(() => vi.fn(async () => "Studio look"));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/server/queries/projects/get-project-name", () => ({
  getProjectNameQuery,
}));

const imageReferenceItem = createLibraryImageReferenceItem();
const onModelItem = createLibraryOnModelItem();
const flatLayItem = createLibraryFlatLayItem();

function QueryWrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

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
    const { result } = renderHook(() => useOpenImageReference(), {
      wrapper: QueryWrapper,
    });

    await act(async () => {
      await result.current.openImageReference(imageReferenceItem.generation);
    });

    const studio = useImageReferenceStore.getState();

    expect(push).toHaveBeenCalledWith("/image-reference");
    expect(studio.view).toBe("results");
    expect(studio.reference?.previewUrl).toBe(
      "https://cdn.example.com/reference.jpg",
    );
    expect(studio.selectedModelId).toBe("amani");
    expect(studio.top.front?.previewUrl).toBe(
      "https://cdn.example.com/top-front.jpg",
    );
    expect(studio.top.front?.confirmed).toBe(true);
    expect(studio.top.back?.previewUrl).toBe(
      "https://cdn.example.com/top-back.jpg",
    );
    expect(studio.bottom.front?.previewUrl).toBe(
      "https://cdn.example.com/bottom-front.jpg",
    );
    expect(studio.bottom.back).toBeNull();
    expect(studio.projectId).toBe(imageReferenceItem.generation.projectId);
    expect(studio.projectName).toBe("Studio look");
    expect(studio.activeGenerationId).toBe(imageReferenceItem.generation.id);
    expect("outputUrl" in studio).toBe(false);
  });

  it("opens On-Model with the saved photos, selections, and both results", async () => {
    const { result } = renderHook(() => useOpenOnModel(), {
      wrapper: QueryWrapper,
    });

    await act(async () => {
      await result.current.openOnModel(onModelItem.generation);
    });

    const studio = useOnModelStore.getState();

    expect(push).toHaveBeenCalledWith("/on-model");
    expect(studio.uploadedModel?.previewUrl).toBe(
      "https://cdn.example.com/model.jpg",
    );
    expect(studio.selectedModelId).toBeNull();
    expect(studio.top.front?.confirmed).toBe(true);
    expect(studio.bottom.back?.previewUrl).toBe(
      "https://cdn.example.com/bottom-back.jpg",
    );
    expect(studio.outputChoice).toBe("front_and_back");
    expect(studio.projectName).toBe("Studio look");
    expect(studio.activeGenerationId).toBe(onModelItem.generation.id);
  });

  it("opens Flat Lay with the saved photos and result", async () => {
    const { result } = renderHook(() => useOpenFlatLay(), {
      wrapper: QueryWrapper,
    });

    await act(async () => {
      await result.current.openFlatLay(flatLayItem.generation);
    });

    const studio = useFlatLayStore.getState();

    expect(push).toHaveBeenCalledWith("/flat-lay");
    expect(studio.top.front?.previewUrl).toBe(
      "https://cdn.example.com/top-front.jpg",
    );
    expect(studio.top.front?.confirmed).toBe(true);
    expect(studio.top.back?.previewUrl).toBe(
      "https://cdn.example.com/top-back.jpg",
    );
    expect(studio.bottom.front).toBeNull();
    expect(studio.projectName).toBe("Studio look");
    expect(studio.activeGenerationId).toBe(flatLayItem.generation.id);
  });
});
