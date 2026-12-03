import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";
import { useLibraryItem } from "@/hooks/library/use-library-item";
import { createLibraryModelItem } from "@/tests/library/helpers/fixtures";

const unusedDelete = vi.hoisted(
  () => () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
);

vi.mock("server-only", () => ({}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/hooks/library/use-library-item", () => ({
  useLibraryItem: vi.fn(),
}));

vi.mock("@/hooks/user-models/use-user-models", () => ({
  useUserModels: () => ({ data: [] }),
}));

vi.mock("@/hooks/user-models/use-add-user-model-from-generation", () => ({
  useAddUserModelFromGeneration: () => ({
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    error: null,
  }),
}));

vi.mock("@/hooks/model-generations/use-delete-model-generation", () => ({
  useDeleteModelGeneration: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/studio/use-open-model-portrait-in-studio", () => ({
  useOpenModelPortraitInStudio: () => ({
    openModelPortraitInStudio: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/generations/use-delete-generation", () => ({
  useDeleteGeneration: unusedDelete,
}));

vi.mock("@/hooks/reference-generations/use-delete-reference-generation", () => ({
  useDeleteReferenceGeneration: unusedDelete,
}));

vi.mock("@/hooks/campaign-generations/use-delete-campaign-generation", () => ({
  useDeleteCampaignGeneration: unusedDelete,
}));

vi.mock("@/hooks/image-reference-generations/use-delete-image-reference-generation", () => ({
  useDeleteImageReferenceGeneration: unusedDelete,
}));

vi.mock("@/hooks/on-model-generations/use-delete-on-model-generation", () => ({
  useDeleteOnModelGeneration: unusedDelete,
}));

vi.mock("@/hooks/flat-lay-generations/use-delete-flat-lay-generation", () => ({
  useDeleteFlatLayGeneration: unusedDelete,
}));

vi.mock("@/hooks/studio/use-open-in-studio", () => ({
  useOpenInStudio: () => ({
    openInStudio: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/reference-generations/use-open-in-reference", () => ({
  useOpenInReference: () => ({
    openInReference: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/image-reference-generations/use-open-image-reference", () => ({
  useOpenImageReference: () => ({
    openImageReference: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/on-model-generations/use-open-on-model", () => ({
  useOpenOnModel: () => ({
    openOnModel: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/flat-lay-generations/use-open-flat-lay", () => ({
  useOpenFlatLay: () => ({
    openFlatLay: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/buffer/use-buffer-handoff", () => ({
  useBufferHandoff: () => ({
    status: "ready",
    checking: false,
    postOpen: false,
    onBufferClick: vi.fn(),
    closePostSheet: vi.fn(),
    closeGuide: vi.fn(),
    openChannelsTab: vi.fn(),
    guide: null,
    tabBlocked: false,
  }),
}));

vi.mock("@/features/buffer/components/buffer-toolbar-notices", () => ({
  BufferToolbarNotices: () => null,
}));

const useLibraryItemMock = vi.mocked(useLibraryItem);

// The library detail page is heavy to render the first time; the default 1000 ms
// async timeout is too tight when the whole suite runs in parallel.
const SLOW_RENDER_TIMEOUT_MS = 5000;

describe("library model form", () => {
  beforeEach(() => {
    const item = createLibraryModelItem();
    useLibraryItemMock.mockReturnValue({
      data: item,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useLibraryItem>);
  });

  afterEach(() => {
    cleanup();
  });

  it("shows a Zod error when the model name is empty", async () => {
    render(
      <LibraryGenerationDetail
        kind="model"
        generationId="223bc8cc-d878-43ec-8b1f-d7c137f9a856"
      />,
    );

    fireEvent.click(
      await screen.findByRole(
        "button",
        { name: /add to models/i },
        { timeout: SLOW_RENDER_TIMEOUT_MS },
      ),
    );

    expect(
      await screen.findByText(
        "Enter a model name.",
        {},
        { timeout: SLOW_RENDER_TIMEOUT_MS },
      ),
    ).toBeInTheDocument();
  });

  it("shows a Zod error for an invalid model name", async () => {
    render(
      <LibraryGenerationDetail
        kind="model"
        generationId="223bc8cc-d878-43ec-8b1f-d7c137f9a856"
      />,
    );

    fireEvent.change(
      await screen.findByLabelText(
        /model name/i,
        {},
        { timeout: SLOW_RENDER_TIMEOUT_MS },
      ),
      {
        target: { value: "???" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: /add to models/i }));

    expect(
      await screen.findByText(
        "Use letters, numbers, spaces, hyphens, or underscores.",
        {},
        { timeout: SLOW_RENDER_TIMEOUT_MS },
      ),
    ).toBeInTheDocument();
  });
});
