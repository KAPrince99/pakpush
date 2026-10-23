import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OutfitControls } from "@/features/outfit-reference/components/outfit-controls";
import { OutfitReferenceWorkspace } from "@/features/outfit-reference/components/outfit-reference-workspace";
import { OutfitResultsCanvas } from "@/features/outfit-reference/components/outfit-results-canvas";
import { OutfitSessionItems } from "@/features/outfit-reference/components/outfit-session-items";
import { OutfitStudioToolbar } from "@/features/outfit-reference/components/outfit-studio-toolbar";
import { useOutfitReferenceStore } from "@/features/outfit-reference/store/outfit-reference-store";
import {
  createOutfitGeneration,
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/outfitReference/helpers/fixtures";
import {
  retryActiveGeneration,
  setMockActiveGeneration,
} from "@/tests/outfitReference/helpers/generateHook";

function readyToGenerate() {
  const store = useOutfitReferenceStore.getState();
  store.setReference(createUploadedPhoto("reference.jpg"));
  store.setGarmentFront("top", createUploadedGarment("top.jpg", true));
}

describe("outfit studio tabs", () => {
  beforeEach(() => {
    useOutfitReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
  });

  afterEach(() => {
    cleanup();
  });

  it("starts on Studio and can switch to Results", () => {
    render(<OutfitStudioToolbar />);

    const studio = screen.getByRole("tab", { name: /studio/i });
    const results = screen.getByRole("tab", { name: /results/i });

    expect(studio).toHaveAttribute("aria-selected", "true");
    expect(results).toHaveAttribute("aria-selected", "false");

    fireEvent.click(results);

    expect(results).toHaveAttribute("aria-selected", "true");
    expect(studio).toHaveAttribute("aria-selected", "false");
    expect(useOutfitReferenceStore.getState().view).toBe("results");
  });

  it("shows the photo canvas in Studio and the empty results pane in Results", () => {
    render(<OutfitReferenceWorkspace />);

    expect(screen.getByText("Upload reference")).toBeInTheDocument();
    expect(screen.queryByText("No result yet")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /results/i }));

    expect(screen.getByText("No result yet")).toBeInTheDocument();
    expect(screen.queryByText("Upload reference")).not.toBeInTheDocument();
  });
});

describe("OutfitControls", () => {
  beforeEach(() => {
    useOutfitReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps Generate disabled until a photo and a confirmed garment are ready", () => {
    render(<OutfitControls />);
    const generate = () => screen.getByRole("button", { name: "Generate" });

    expect(generate()).toBeDisabled();
    expect(
      screen.getByText("Add a photo and confirm a top or bottom."),
    ).toBeInTheDocument();

    act(() => {
      readyToGenerate();
    });

    expect(generate()).toBeEnabled();
    expect(screen.getByText("Ready to generate")).toBeInTheDocument();
  });
});

describe("OutfitResultsCanvas", () => {
  beforeEach(() => {
    useOutfitReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    retryActiveGeneration.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows status copy for each generation stage", () => {
    const cases = [
      {
        generation: createOutfitGeneration({
          status: "pending",
          stage: "preparing",
        }),
        copy: "Getting things ready",
      },
      {
        generation: createOutfitGeneration({
          status: "processing",
          stage: "generating",
        }),
        copy: "Bringing your look to life",
      },
      {
        generation: createOutfitGeneration({
          status: "processing",
          stage: "saving",
        }),
        copy: "Almost there",
      },
      {
        generation: createOutfitGeneration({
          status: "completed",
          stage: "saving",
          output_url: "https://example.com/out.webp",
        }),
        copy: "Your images are ready",
      },
      {
        generation: createOutfitGeneration({
          status: "failed",
          stage: "generating",
          error: "Unable to generate image.",
          error_code: "provider",
        }),
        copy: "Something went wrong. Please try again",
      },
    ] as const;

    const { rerender } = render(<OutfitResultsCanvas />);
    expect(screen.getByText("No result yet")).toBeInTheDocument();

    for (const { generation, copy } of cases) {
      setMockActiveGeneration(generation);
      rerender(<OutfitResultsCanvas />);
      expect(screen.getByText(copy)).toBeInTheDocument();
    }
  });

  it("shows Try again on a failed job and retries when clicked", () => {
    readyToGenerate();
    setMockActiveGeneration(
      createOutfitGeneration({
        status: "failed",
        stage: "generating",
        error: "Unable to generate image.",
        error_code: "provider",
      }),
    );

    render(<OutfitResultsCanvas />);

    const retry = screen.getByRole("button", { name: "Try again" });
    expect(retry).toBeEnabled();

    fireEvent.click(retry);
    expect(retryActiveGeneration).toHaveBeenCalledOnce();
  });
});

describe("OutfitSessionItems", () => {
  beforeEach(() => {
    useOutfitReferenceStore.getState().resetSession();
  });

  afterEach(() => {
    cleanup();
  });

  it("lists confirmed garments and marks unconfirmed fronts", () => {
    const empty = render(<OutfitSessionItems />);

    expect(screen.getByText("Items selected and uploaded")).toBeInTheDocument();
    expect(screen.queryByText("Top front")).not.toBeInTheDocument();
    expect(screen.queryByText("Bottom front")).not.toBeInTheDocument();

    empty.unmount();

    const store = useOutfitReferenceStore.getState();
    store.setReference(createUploadedPhoto("scene.jpg"));
    store.setSelectedModelId("amani");
    store.setGarmentFront("top", createUploadedGarment("shirt.jpg", true));
    store.setGarmentBack("top", createUploadedPhoto("shirt-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("pants.jpg"));

    render(<OutfitSessionItems />);

    expect(screen.getByText("Photo")).toBeInTheDocument();
    expect(screen.getByText("scene.jpg")).toBeInTheDocument();
    expect(screen.getByText("Amani")).toBeInTheDocument();
    expect(screen.getByText("Top front")).toBeInTheDocument();
    expect(screen.getByText("shirt.jpg")).toBeInTheDocument();
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("Top back")).toBeInTheDocument();
    expect(screen.getByText("Bottom front")).toBeInTheDocument();
    expect(screen.getByText("pants.jpg")).toBeInTheDocument();
    expect(screen.getByText("Not confirmed")).toBeInTheDocument();
  });
});
