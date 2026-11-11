import { resetMockUsageSummary } from "@/tests/usage/helpers/mock-usage-summary";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageReferenceControls } from "@/features/image-reference/components/image-reference-controls";
import { ImageReferenceGarmentSheet } from "@/features/image-reference/components/image-reference-garment-sheet";
import { ImageReferenceModelCard } from "@/features/image-reference/components/image-reference-model-card";
import { ImageReferenceModelSheet } from "@/features/image-reference/components/image-reference-model-sheet";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { ImageReferenceSetupEditor } from "@/features/image-reference/components/image-reference-setup-editor";
import { ImageReferenceWorkspace } from "@/features/image-reference/components/image-reference-workspace";
import { ImageReferenceResultsCanvas } from "@/features/image-reference/components/image-reference-results-canvas";
import { ImageReferenceSessionItems } from "@/features/image-reference/components/image-reference-session-items";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { imageReferenceTourStorage } from "@/features/studio-tour/image-reference/storage";
import {
  createImageReferenceGeneration,
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";
import {
  retryActiveGeneration,
  setMockActiveGeneration,
} from "@/tests/imageReference/helpers/generateHook";
import { updateProjectNameMutate } from "@/tests/imageReference/helpers/renameHook";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () =>
    createMockTourPersistence({ dismissed: true }),
}));

function readyToGenerate() {
  const store = useImageReferenceStore.getState();
  store.setReference(createUploadedPhoto("reference.jpg"));
  store.setGarmentFront("top", createUploadedGarment("top.jpg", true));
}

describe("image reference studio layout", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    resetMockUsageSummary();
    vi.spyOn(imageReferenceTourStorage, "isDismissed").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("hides Studio/Results tabs and keeps the center for results only", () => {
    render(<ImageReferenceWorkspace />);

    expect(screen.queryByRole("tablist", { name: "Studio views" })).toBeNull();
    expect(screen.getByText("No result yet")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Upload Reference" }),
    ).toBeInTheDocument();
  });

  it("puts Upload Reference first in the editor", () => {
    render(<ImageReferenceSetupEditor />);

    const uploadReference = screen.getByRole("button", {
      name: "Upload Reference",
    });
    const topGarment = screen.getByRole("button", { name: "Top garment" });
    expect(
      uploadReference.compareDocumentPosition(topGarment) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("ImageReferenceControls", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    resetMockUsageSummary();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps Generate disabled until a photo and a confirmed garment are ready", () => {
    render(<ImageReferenceControls />);
    const generate = () => screen.getByRole("button", { name: "Generate" });

    expect(screen.getByText("3 Credits")).toBeInTheDocument();

    expect(generate()).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Upload Reference" }),
    ).toBeInTheDocument();

    act(() => {
      readyToGenerate();
    });

    expect(generate()).toBeEnabled();
  });
});

describe("ImageReferenceResultsCanvas", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    retryActiveGeneration.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows status copy for each generation stage", () => {
    const cases = [
      {
        generation: createImageReferenceGeneration({
          id: "11111111-1111-1111-1111-111111111111",
          status: "pending",
          stage: "preparing",
        }),
        copy: "Getting things ready",
      },
      {
        generation: createImageReferenceGeneration({
          id: "22222222-2222-2222-2222-222222222222",
          status: "processing",
          stage: "generating",
        }),
        copy: "Bringing your look to life",
      },
      {
        generation: createImageReferenceGeneration({
          id: "33333333-3333-3333-3333-333333333333",
          status: "processing",
          stage: "saving",
        }),
        copy: "Almost there",
      },
      {
        generation: createImageReferenceGeneration({
          id: "44444444-4444-4444-4444-444444444444",
          status: "failed",
          stage: "generating",
          error: "Unable to generate image.",
          error_code: "provider",
        }),
        copy: "Unable to generate image.",
      },
    ] as const;

    const { rerender } = render(<ImageReferenceResultsCanvas />);
    expect(screen.getByText("No result yet")).toBeInTheDocument();

    for (const { generation, copy } of cases) {
      setMockActiveGeneration(generation);
      rerender(<ImageReferenceResultsCanvas />);
      expect(screen.getByText(copy)).toBeInTheDocument();
    }
  });

  it("shows Try again on a failed job and retries when clicked", () => {
    readyToGenerate();
    setMockActiveGeneration(
      createImageReferenceGeneration({
        status: "failed",
        stage: "generating",
        error: "Unable to generate image.",
        error_code: "provider",
      }),
    );

    render(<ImageReferenceResultsCanvas />);

    const retry = screen.getByRole("button", { name: "Try again" });
    expect(retry).toBeEnabled();

    fireEvent.click(retry);
    expect(retryActiveGeneration).toHaveBeenCalledOnce();
  });
});

describe("ImageReferenceSessionItems", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    vi.spyOn(imageReferenceTourStorage, "isDismissed").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("lists uploaded garments as ready", () => {
    const empty = render(<ImageReferenceSessionItems />);

    expect(screen.getByText("Items selected and uploaded")).toBeInTheDocument();
    expect(screen.queryByText("Top front")).not.toBeInTheDocument();
    expect(screen.queryByText("Bottom front")).not.toBeInTheDocument();

    empty.unmount();

    const store = useImageReferenceStore.getState();
    store.setReference(createUploadedPhoto("scene.jpg"));
    store.setSelectedModelId("amani");
    store.setGarmentFront("top", createUploadedGarment("shirt.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("shirt-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("pants.jpg"));

    render(<ImageReferenceSessionItems />);

    expect(screen.getByText("Photo")).toBeInTheDocument();
    expect(screen.getByText("scene.jpg")).toBeInTheDocument();
    expect(screen.getByText("Amani")).toBeInTheDocument();
    expect(screen.getByText("Top front")).toBeInTheDocument();
    expect(screen.getByText("shirt.jpg")).toBeInTheDocument();
    expect(screen.getAllByText("Ready")).toHaveLength(2);
    expect(screen.getByText("Top back")).toBeInTheDocument();
    expect(screen.getByText("Bottom front")).toBeInTheDocument();
    expect(screen.getByText("pants.jpg")).toBeInTheDocument();
    expect(screen.queryByText("Not confirmed")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear Photo" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Photo" })).not.toBeInTheDocument();
  });

  it("opens the matching editor when a selected card is edited", () => {
    const scrollIntoView = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockImplementation(() => {});
    const store = useImageReferenceStore.getState();
    store.setView("results");
    store.setReference(createUploadedPhoto("scene.jpg"));
    store.setSelectedModelId("amani");
    store.setGarmentFront("top", createUploadedGarment("shirt.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("shirt-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("pants.jpg", true));
    store.setGarmentBack("bottom", createUploadedPhoto("pants-back.jpg"));
    setMockActiveGeneration(
      createImageReferenceGeneration({
        status: "completed",
        stage: "saving",
        output_url: "https://example.com/out.webp",
      }),
    );
    useImageReferenceStore.setState({
      editorPanel: "result",
    });

    render(
      <>
        <ImageReferenceSessionItems />
        <ImageReferenceSetupEditor />
        <ImageReferenceModelSheet />
        <ImageReferenceGarmentSheet />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Photo" }));
    expect(useImageReferenceStore.getState().editorPanel).toBe("settings");
    expect(useImageReferenceStore.getState().settingsSection).toBe("reference");
    expect(scrollIntoView).toHaveBeenCalled();
    expect(scrollIntoView.mock.instances.at(-1)).toHaveAttribute(
      "id",
      "image-reference-editor-reference",
    );
    expect(screen.getByRole("button", { name: "Edit Model" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear Model" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Choose model" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Top garment" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Bottom garment" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Model" }));
    expect(useImageReferenceStore.getState().modelSheetOpen).toBe(true);
    expect(
      screen.getByRole("dialog", { name: "Choose model" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(useImageReferenceStore.getState().modelSheetOpen).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Edit Top front" }));
    expect(useImageReferenceStore.getState().garmentSheetKind).toBe("top");
    expect(
      screen.getByRole("dialog", { name: "Top garment" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Bottom back" }));
    expect(useImageReferenceStore.getState().garmentSheetKind).toBe("bottom");
    expect(
      screen.getByRole("dialog", { name: "Bottom garment" }),
    ).toBeInTheDocument();

    scrollIntoView.mockRestore();
  });

  it("unselects a model when its card is clicked again", () => {
    const amani = MODEL_CATALOG.find((model) => model.id === "amani");
    if (!amani) {
      throw new Error("Missing Amani model");
    }

    render(<ImageReferenceModelCard model={amani} />);
    const card = screen.getByRole("button", { name: "Select Amani" });

    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "true");
    expect(useImageReferenceStore.getState().selectedModelId).toBe("amani");

    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "false");
    expect(useImageReferenceStore.getState().selectedModelId).toBeNull();
  });
});

describe("ImageReferenceProjectHeading", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
    updateProjectNameMutate.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps a rename local until a project exists", () => {
    render(<ImageReferenceStudioToolbar />);

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    fireEvent.change(screen.getByLabelText("Project name"), {
      target: { value: "Look 1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save project name" }));

    expect(useImageReferenceStore.getState().projectName).toBe("Look 1");
    expect(updateProjectNameMutate).not.toHaveBeenCalled();
  });

  it("saves the rename on the project after generate", () => {
    const projectId = "823bc8cc-d878-43ec-8b1f-d7c137f9a856";
    useImageReferenceStore.getState().setProjectId(projectId);

    render(<ImageReferenceStudioToolbar />);

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    fireEvent.change(screen.getByLabelText("Project name"), {
      target: { value: "Look 1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save project name" }));

    expect(updateProjectNameMutate).toHaveBeenCalledWith(
      { projectId, name: "Look 1" },
      expect.any(Object),
    );
    expect(useImageReferenceStore.getState().projectName).toBe("Project Name");
  });
});
