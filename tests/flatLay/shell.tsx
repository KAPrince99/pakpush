import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FlatLayWorkspace } from "@/features/flat-lay/components/flat-lay-workspace";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { createUploadedGarment } from "@/tests/imageReference/helpers/fixtures";
import {
  resetMockFlatLayStudioGenerate,
  setMockFlatLayStudioGenerate,
} from "@/tests/flatLay/helpers/generateHook";

describe("flat-lay studio shell", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
    resetMockFlatLayStudioGenerate();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows one result canvas and hides the studio tabs", () => {
    render(<FlatLayWorkspace />);

    expect(screen.getByText("Flat Lay")).toBeInTheDocument();
    expect(screen.getByText("No result yet")).toBeInTheDocument();
    expect(screen.queryByRole("tablist", { name: "Studio views" })).toBeNull();
    expect(screen.queryByText("Upload a top")).toBeNull();
    expect(
      screen.getByRole("button", { name: "New project" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Post to socials" }),
    ).toBeInTheDocument();
  });

  it("shows a completed flat-lay photo in the center", () => {
    setMockFlatLayStudioGenerate({
      outputUrl: "https://example.com/flat-lay.jpg",
      status: "completed",
      hasGeneratedResult: true,
    });
    useFlatLayStore.setState({ activeGenerationId: "gen-1" });

    render(<FlatLayWorkspace />);

    expect(screen.getByAltText("Generated product photo")).toHaveAttribute(
      "src",
      "https://example.com/flat-lay.jpg",
    );
    expect(screen.queryByText("No result yet")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Download generated image" }),
    ).toBeEnabled();
  });

  it("keeps selected cards on Edit until New project", () => {
    const store = useFlatLayStore.getState();
    store.setGarmentFront("top", createUploadedGarment("bag.jpg"));
    setMockFlatLayStudioGenerate({ hasGeneratedResult: true });
    useFlatLayStore.setState({ activeGenerationId: "gen-1" });

    render(<FlatLayWorkspace />);

    expect(
      screen.getByRole("button", { name: "Edit Product" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Product" }));
    expect(useFlatLayStore.getState().settingsSection).toBe("product");

    fireEvent.click(screen.getByRole("button", { name: "New project" }));

    expect(screen.queryByRole("button", { name: "Edit Product" })).toBeNull();
    expect(useFlatLayStore.getState().activeGenerationId).toBeNull();
    expect(useFlatLayStore.getState().top.front).toBeNull();
  });

  it("shows Try again when generation fails", () => {
    setMockFlatLayStudioGenerate({
      status: "failed",
      generationError: "Unable to generate image.",
      outputUrl: null,
    });
    useFlatLayStore.setState({ activeGenerationId: "gen-1" });

    render(<FlatLayWorkspace />);

    expect(screen.getByText("Unable to generate image.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("shows detected product at the top while generating, then hides it when ready", () => {
    setMockFlatLayStudioGenerate({
      isGenerating: true,
      status: "processing",
      stage: "generating",
      productCategory: "clothing",
      productType: "dry jeans",
      outputUrl: null,
    });
    useFlatLayStore.setState({ activeGenerationId: "gen-1" });

    const { rerender } = render(<FlatLayWorkspace />);

    expect(screen.getByText("Detected")).toBeInTheDocument();
    expect(screen.getByText("Clothing · dry jeans")).toBeInTheDocument();

    setMockFlatLayStudioGenerate({
      status: "completed",
      outputUrl: "https://example.com/flat-lay.jpg",
      hasGeneratedResult: true,
      productCategory: "clothing",
      productType: "dry jeans",
    });
    useFlatLayStore.setState({ activeGenerationId: "gen-ready" });
    rerender(<FlatLayWorkspace />);

    expect(screen.queryByText("Detected")).toBeNull();
    expect(screen.queryByText("Clothing · dry jeans")).toBeNull();
    expect(screen.getByAltText("Generated product photo")).toBeInTheDocument();
  });
});
