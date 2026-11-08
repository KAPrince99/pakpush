import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";
import { useLibraryItem } from "@/hooks/library/use-library-item";
import {
  createLibraryFlatLayItem,
  createLibraryImageReferenceItem,
  createLibraryOnModelItem,
} from "@/tests/library/helpers/fixtures";
import type { LibraryItem } from "@/features/library/types";

async function findOpenButton(name: RegExp) {
  return screen.findByRole("button", { name });
}

const { openImageReference, openOnModel, openFlatLay, mutateDelete, unusedDelete } =
  vi.hoisted(() => ({
    openImageReference: vi.fn(),
    openOnModel: vi.fn(),
    openFlatLay: vi.fn(),
    mutateDelete: vi.fn(),
    unusedDelete: () => ({
      mutate: vi.fn(),
      reset: vi.fn(),
      isPending: false,
      isError: false,
    }),
  }));

vi.mock("server-only", () => ({}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/hooks/library/use-library-item", () => ({
  useLibraryItem: vi.fn(),
}));

vi.mock("@/hooks/image-reference-generations/use-open-image-reference", () => ({
  useOpenImageReference: () => ({
    openImageReference,
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/on-model-generations/use-open-on-model", () => ({
  useOpenOnModel: () => ({
    openOnModel,
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/flat-lay-generations/use-open-flat-lay", () => ({
  useOpenFlatLay: () => ({
    openFlatLay,
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/flat-lay-generations/use-flat-lay-generations-by-batch", () => ({
  useFlatLayGenerationsByBatch: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/image-reference-generations/use-delete-image-reference-generation", () => ({
  useDeleteImageReferenceGeneration: () => ({
    mutate: mutateDelete,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/on-model-generations/use-delete-on-model-generation", () => ({
  useDeleteOnModelGeneration: () => ({
    mutate: mutateDelete,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/flat-lay-generations/use-delete-flat-lay-generation", () => ({
  useDeleteFlatLayGeneration: () => ({
    mutate: mutateDelete,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/generations/use-delete-generation", () => ({
  useDeleteGeneration: unusedDelete,
}));

vi.mock("@/hooks/model-generations/use-delete-model-generation", () => ({
  useDeleteModelGeneration: unusedDelete,
}));

vi.mock("@/hooks/reference-generations/use-delete-reference-generation", () => ({
  useDeleteReferenceGeneration: unusedDelete,
}));

vi.mock("@/hooks/campaign-generations/use-delete-campaign-generation", () => ({
  useDeleteCampaignGeneration: unusedDelete,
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

vi.mock("@/hooks/studio/use-open-model-portrait-in-studio", () => ({
  useOpenModelPortraitInStudio: () => ({
    openModelPortraitInStudio: vi.fn(),
    isPreparing: false,
    error: null,
  }),
}));

vi.mock("@/hooks/user-models/use-user-models", () => ({
  useUserModels: () => ({ data: [] }),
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

vi.mock("@/hooks/projects/use-update-project-name", () => ({
  useUpdateProjectName: () => ({
    mutate: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/library/use-library-project-generations", () => ({
  useLibraryProjectGenerations: () => ({
    data: [],
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/user-models/use-add-user-model-from-generation", () => ({
  useAddUserModelFromGeneration: () => ({
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    error: null,
  }),
}));

const useLibraryItemMock = vi.mocked(useLibraryItem);

function renderSavedLook(item: LibraryItem) {
  useLibraryItemMock.mockReturnValue({
    data: item,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useLibraryItem>);

  render(
    <LibraryGenerationDetail kind={item.kind} generationId={item.id} />,
  );
}

describe("saved look pages", () => {
  beforeEach(() => {
    openImageReference.mockReset();
    openOnModel.mockReset();
    openFlatLay.mockReset();
    mutateDelete.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("lets you open, download, and delete an Image Reference look", async () => {
    const item = createLibraryImageReferenceItem();
    renderSavedLook(item);

    const openButton = await findOpenButton(/open image reference/i);
    expect(openButton).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /download image/i }),
    ).toBeInTheDocument();

    fireEvent.click(openButton);
    expect(openImageReference).toHaveBeenCalledWith(item.generation);

    fireEvent.click(screen.getByRole("button", { name: /delete generation/i }));
    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(mutateDelete).toHaveBeenCalledWith(item.id, expect.any(Object));
  });

  it("lets you open, download, and delete an On-Model look", async () => {
    const item = createLibraryOnModelItem();
    renderSavedLook(item);

    const openButton = await findOpenButton(/open on-model/i);
    expect(openButton).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /download image/i }),
    ).toBeInTheDocument();

    fireEvent.click(openButton);
    expect(openOnModel).toHaveBeenCalledWith(item.generation);

    fireEvent.click(screen.getByRole("button", { name: /delete generation/i }));
    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(mutateDelete).toHaveBeenCalledWith(item.id, expect.any(Object));
  });

  it("lets you open, download, and delete a Flat Lay look", async () => {
    const item = createLibraryFlatLayItem();
    renderSavedLook(item);

    const openButton = await findOpenButton(/open flat lay/i);
    expect(openButton).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /download image/i }),
    ).toBeInTheDocument();

    fireEvent.click(openButton);
    expect(openFlatLay).toHaveBeenCalledWith(item.generation);

    fireEvent.click(screen.getByRole("button", { name: /delete generation/i }));
    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(mutateDelete).toHaveBeenCalledWith(item.id, expect.any(Object));
  });
});
