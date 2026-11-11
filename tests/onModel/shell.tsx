import { resetMockUsageSummary } from "@/tests/usage/helpers/mock-usage-summary";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnModelWorkspace } from "@/features/on-model/components/on-model-workspace";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { onModelTourStorage } from "@/features/studio-tour/on-model/storage";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";
import {
  resetMockOnModelStudioGenerate,
  setMockOnModelStudioGenerate,
} from "@/tests/onModel/helpers/generateHook";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () =>
    createMockTourPersistence({ dismissed: true }),
}));

describe("on-model studio shell", () => {
  beforeEach(() => {
    useOnModelStore.getState().resetSession();
    resetMockOnModelStudioGenerate();
    resetMockUsageSummary();
    vi.spyOn(onModelTourStorage, "isDismissed").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows one result canvas and hides the studio tabs", () => {
    render(<OnModelWorkspace />);

    expect(screen.getByText("On-Model")).toBeInTheDocument();
    expect(screen.getByText("No result yet")).toBeInTheDocument();
    expect(screen.queryByRole("tablist", { name: "Studio views" })).toBeNull();
    expect(screen.queryByText("Upload reference")).toBeNull();
    expect(
      screen.getByRole("button", { name: "New project" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Post to socials" }),
    ).toBeInTheDocument();
  });

  it("shows a completed full-body photo in the center", () => {
    setMockOnModelStudioGenerate({
      outputUrl: "https://example.com/look.jpg",
      status: "completed",
      hasGeneratedResult: true,
    });
    useOnModelStore.setState({ activeGenerationId: "gen-1" });

    render(<OnModelWorkspace />);

    expect(screen.getByAltText("Generated on-model photo")).toHaveAttribute(
      "src",
      "https://example.com/look.jpg",
    );
    expect(screen.queryByText("No result yet")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Download generated image" }),
    ).toBeEnabled();
  });

  it("keeps selected cards on Edit until New project", () => {
    const store = useOnModelStore.getState();
    store.setSelectedModelId("amani");
    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    setMockOnModelStudioGenerate({ hasGeneratedResult: true });
    useOnModelStore.setState({ activeGenerationId: "gen-1" });

    render(<OnModelWorkspace />);

    expect(screen.getByRole("button", { name: "Edit Model" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Top front" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Bottom front" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Top front" }));
    expect(useOnModelStore.getState().garmentSheetKind).toBe("top");

    fireEvent.click(screen.getByRole("button", { name: "New project" }));

    expect(screen.queryByRole("button", { name: "Edit Model" })).toBeNull();
    expect(useOnModelStore.getState().activeGenerationId).toBeNull();
    expect(useOnModelStore.getState().selectedModelId).toBeNull();
  });

  it("shows a spinner in the back slot while that photo is still generating", () => {
    setMockOnModelStudioGenerate({
      outputUrl: "https://example.com/front.jpg",
      outputBackUrl: null,
      isGenerating: true,
      status: "processing",
    });
    useOnModelStore.setState({
      outputChoice: "front_and_back",
      resultView: "front",
      activeGenerationId: "gen-1",
    });

    render(<OnModelWorkspace />);

    expect(screen.getByAltText("Generated on-model photo")).toHaveAttribute(
      "src",
      "https://example.com/front.jpg",
    );
    expect(screen.getByRole("status", { name: "Generating the back photo" })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Back image" })).toBeNull();
  });

  it("shows the generated front and back and switches the center photo", () => {
    setMockOnModelStudioGenerate({
      outputUrl: "https://example.com/front.jpg",
      outputBackUrl: "https://example.com/back.jpg",
      status: "completed",
      hasGeneratedResult: true,
    });
    useOnModelStore.setState({
      outputChoice: "front_and_back",
      resultView: "front",
      activeGenerationId: "gen-1",
    });

    render(<OnModelWorkspace />);

    expect(screen.queryByRole("button", { name: "Edit Model" })).toBeNull();
    expect(screen.getByAltText("Generated on-model photo")).toHaveAttribute(
      "src",
      "https://example.com/front.jpg",
    );

    fireEvent.click(screen.getByRole("radio", { name: "Back image" }));

    expect(screen.getByAltText("Generated on-model photo from behind")).toHaveAttribute(
      "src",
      "https://example.com/back.jpg",
    );
    expect(screen.getByRole("radio", { name: "Front image" })).toHaveClass(
      "p-3",
    );
    expect(screen.getByRole("radio", { name: "Front image" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(screen.getByRole("radio", { name: "Back image" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
