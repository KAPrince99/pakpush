import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { useOpenImageReferenceInVirtualTryOn } from "@/hooks/image-reference-generations/use-open-image-reference-in-virtual-try-on";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/server/queries/projects/get-project-name", () => ({
  getProjectNameQuery: vi.fn(async () => null),
}));

describe("useOpenImageReferenceInVirtualTryOn", () => {
  beforeEach(() => {
    push.mockReset();
    useVirtualTryOnStore.getState().resetSession();
    useVirtualTryOnStore.getState().setSelectedProductId("orange-glasses");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["ir-result"], { type: "image/jpeg" }),
      })),
    );
  });

  it("loads the Image Reference result as the person photo and opens /studio", async () => {
    const { result } = renderHook(() => useOpenImageReferenceInVirtualTryOn());

    await act(async () => {
      await result.current.openInVirtualTryOn(
        "https://cdn.example.com/image-reference-result.jpg",
      );
    });

    const studio = useVirtualTryOnStore.getState();

    expect(push).toHaveBeenCalledWith("/studio");
    expect(studio.personPhoto?.previewUrl).toBe(
      "https://cdn.example.com/image-reference-result.jpg",
    );
    expect(studio.selectedProductId).toBeNull();
    expect(studio.uploadedProduct).toBeNull();
    expect(studio.activeGenerationId).toBeNull();
    expect(studio.editorPanel).toBe("settings");
  });

  it("sets an error when there is no result url", async () => {
    const { result } = renderHook(() => useOpenImageReferenceInVirtualTryOn());

    await act(async () => {
      await result.current.openInVirtualTryOn(null);
    });

    expect(push).not.toHaveBeenCalled();
    expect(result.current.error).toBe(
      "Generate an Image Reference result first.",
    );
  });
});
