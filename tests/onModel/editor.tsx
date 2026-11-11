import { resetMockUsageSummary } from "@/tests/usage/helpers/mock-usage-summary";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnModelControls } from "@/features/on-model/components/on-model-controls";
import { OnModelGarmentSheet } from "@/features/on-model/components/on-model-garment-sheet";
import { OnModelModelCard } from "@/features/on-model/components/on-model-model-card";
import { OnModelModelSheet } from "@/features/on-model/components/on-model-model-sheet";
import { OnModelSessionItems } from "@/features/on-model/components/on-model-session-items";
import { OnModelSetupEditor } from "@/features/on-model/components/on-model-setup-editor";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { onModelTourStorage } from "@/features/studio-tour/on-model/storage";
import {
  createImageFile,
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";
import {
  resetMockOnModelStudioGenerate,
  setMockOnModelStudioGenerate,
} from "@/tests/onModel/helpers/generateHook";

describe("on-model editor", () => {
  beforeEach(() => {
    useOnModelStore.getState().resetSession();
    resetMockOnModelStudioGenerate();
    resetMockUsageSummary();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:on-model");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(onModelTourStorage, "isCompleted").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps Generate off until a model and at least one garment photo are ready", () => {
    render(
      <>
        <OnModelControls />
      </>,
    );
    const generate = () => screen.getByRole("button", { name: "Generate" });

    expect(generate()).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Choose model" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select Amani" })).toBeNull();

    act(() => {
      useOnModelStore.getState().setSelectedModelId("amani");
    });

    expect(generate()).toBeDisabled();

    act(() => {
      useOnModelStore
        .getState()
        .setGarmentFront("top", createUploadedGarment("top.jpg"));
    });

    expect(generate()).toBeEnabled();

    fireEvent.click(generate());
    expect(useOnModelStore.getState().activeGenerationId).toBeNull();
  });

  it("lets the user choose a back photo without requiring back uploads", () => {
    render(<OnModelControls />);

    const front = screen.getByRole("radio", { name: "Front" });
    const both = screen.getByRole("radio", { name: "Front and back" });

    expect(front).toHaveAttribute("aria-checked", "true");
    expect(both).toHaveAttribute("aria-checked", "false");

    fireEvent.click(both);
    expect(useOnModelStore.getState().outputChoice).toBe("front_and_back");
    expect(both).toHaveAttribute("aria-checked", "true");

    act(() => {
      const store = useOnModelStore.getState();
      store.setSelectedModelId("amani");
      store.setGarmentFront("top", createUploadedGarment("top.jpg"));
      store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    });

    expect(screen.getByRole("button", { name: "Generate" })).toBeEnabled();
  });

  it("shows the change box after a result", () => {
    setMockOnModelStudioGenerate({ hasGeneratedResult: true });
    useOnModelStore.setState({ activeGenerationId: "gen-1" });
    render(<OnModelControls />);

    expect(
      screen.getByLabelText("Describe what you want to change"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Flat lay" })).toBeNull();
    expect(screen.queryByText("The full-body photo is in the center.")).toBeNull();

    fireEvent.change(
      screen.getByLabelText("Describe what you want to change"),
      {
        target: { value: "warmer light" },
      },
    );
    expect(useOnModelStore.getState().changePrompt).toBe("warmer light");
  });

  it("stores an optional back from the garment sheet", () => {
    render(
      <>
        <OnModelSetupEditor />
        <OnModelGarmentSheet />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Top garment" }));
    expect(useOnModelStore.getState().garmentSheetKind).toBe("top");

    const dialog = screen.getByRole("dialog", { name: "Top garment" });
    const inputs = dialog.querySelectorAll("input[type='file']");
    const backInput = inputs[1];

    if (!backInput) {
      throw new Error("Missing top back upload");
    }

    fireEvent.change(backInput, {
      target: { files: [createImageFile("top-back.jpg")] },
    });

    expect(useOnModelStore.getState().top.back?.fileName).toBe("top-back.jpg");
    expect(useOnModelStore.getState().top.front).toBeNull();
  });

  it("opens model and garment sheets from Edit actions", () => {
    const store = useOnModelStore.getState();
    store.setSelectedModelId("amani");
    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    store.setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    store.setGarmentBack("bottom", createUploadedPhoto("bottom-back.jpg"));
    setMockOnModelStudioGenerate({ hasGeneratedResult: true });
    useOnModelStore.setState({ activeGenerationId: "gen-1" });

    render(
      <>
        <OnModelSessionItems />
        <OnModelSetupEditor />
        <OnModelModelSheet />
        <OnModelGarmentSheet />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Model" }));
    expect(useOnModelStore.getState().modelSheetOpen).toBe(true);
    expect(screen.getByRole("dialog", { name: "Choose model" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(useOnModelStore.getState().modelSheetOpen).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Edit Top front" }));
    expect(useOnModelStore.getState().garmentSheetKind).toBe("top");
    expect(screen.getByRole("dialog", { name: "Top garment" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Bottom back" }));
    expect(useOnModelStore.getState().garmentSheetKind).toBe("bottom");
    expect(screen.getByRole("dialog", { name: "Bottom garment" })).toBeInTheDocument();
  });

  it("lets the user choose a model from the sheet", () => {
    render(
      <>
        <OnModelSetupEditor />
        <OnModelModelSheet />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Choose model" }));
    expect(useOnModelStore.getState().modelSheetOpen).toBe(true);
    expect(screen.getByRole("button", { name: "Select Amani" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Select Iris" })).toBeInTheDocument();
    expect(screen.getByText("Upload custom")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select Amani" }));
    expect(useOnModelStore.getState().selectedModelId).toBe("amani");
    expect(useOnModelStore.getState().modelSheetOpen).toBe(false);
    expect(screen.getByRole("button", { name: "Choose model" })).toBeInTheDocument();
  });

  it("clears a catalog model when its card is clicked again", () => {
    const amani = MODEL_CATALOG.find((model) => model.id === "amani");
    if (!amani) {
      throw new Error("Missing Amani model");
    }

    render(<OnModelModelCard model={amani} />);
    const card = screen.getByRole("button", { name: "Select Amani" });

    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "false");
    expect(useOnModelStore.getState().selectedModelId).toBeNull();
  });

  it("opens the background sheet and shows a completion check after selection", () => {
    const { rerender } = render(<OnModelSetupEditor />);

    expect(
      screen.getByRole("button", { name: "Select Background" }),
    ).toBeInTheDocument();
    expect(useOnModelStore.getState().backgroundSheetOpen).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Select Background" }));
    expect(useOnModelStore.getState().backgroundSheetOpen).toBe(true);

    act(() => {
      useOnModelStore.getState().setBackgroundPreset("soft_black");
      useOnModelStore.getState().closeBackgroundSheet();
    });
    rerender(<OnModelSetupEditor />);

    expect(useOnModelStore.getState().backgroundChosen).toBe(true);
    expect(
      screen
        .getByRole("button", { name: "Select Background" })
        .querySelector("svg"),
    ).not.toBeNull();
  });
});
