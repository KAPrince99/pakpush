import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnModelControls } from "@/features/on-model/components/on-model-controls";
import { OnModelModelCard } from "@/features/on-model/components/on-model-model-card";
import { OnModelSessionItems } from "@/features/on-model/components/on-model-session-items";
import { OnModelSetupEditor } from "@/features/on-model/components/on-model-setup-editor";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { MODEL_CATALOG } from "@/features/models/catalog";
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
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:on-model");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps Generate off until a model and both fronts are ready", () => {
    render(<OnModelControls />);
    const generate = () => screen.getByRole("button", { name: "Generate" });

    expect(generate()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Select Amani" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Select Iris" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select Malik" })).toBeNull();
    expect(
      screen.getByText("Add a model, a top front, and a bottom front."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Add a front for the top and the bottom. Back views are optional."),
    ).toBeInTheDocument();

    act(() => {
      const store = useOnModelStore.getState();
      store.setSelectedModelId("amani");
      store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    });

    expect(generate()).toBeDisabled();

    act(() => {
      useOnModelStore
        .getState()
        .setGarmentFront("bottom", createUploadedGarment("bottom.jpg"));
    });

    expect(generate()).toBeEnabled();
    expect(screen.getByText("Ready to generate")).toBeInTheDocument();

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

    expect(screen.getByLabelText("What should change?")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Flat lay" })).toBeNull();
    expect(screen.queryByText("The full-body photo is in the center.")).toBeNull();

    fireEvent.change(screen.getByLabelText("What should change?"), {
      target: { value: "warmer light" },
    });
    expect(useOnModelStore.getState().changePrompt).toBe("warmer light");
  });

  it("stores an optional back without using it to unlock Generate", () => {
    render(<OnModelSetupEditor />);
    const top = document.getElementById("on-model-editor-top");
    const inputs = top?.querySelectorAll("input[type='file']");
    const backInput = inputs?.[1];

    if (!backInput) {
      throw new Error("Missing top back upload");
    }

    fireEvent.change(backInput, {
      target: { files: [createImageFile("top-back.jpg")] },
    });

    expect(useOnModelStore.getState().top.back?.fileName).toBe("top-back.jpg");
    expect(useOnModelStore.getState().top.front).toBeNull();
  });

  it("scrolls Edit to the matching settings section", () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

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
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Model" }));
    expect(useOnModelStore.getState().settingsSection).toBe("model");
    expect(scrollIntoView.mock.instances.at(-1)).toHaveAttribute(
      "id",
      "on-model-editor-model",
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Top front" }));
    expect(scrollIntoView.mock.instances.at(-1)).toHaveAttribute(
      "id",
      "on-model-editor-top",
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Bottom back" }));
    expect(useOnModelStore.getState().settingsSection).toBe("bottom");
    expect(scrollIntoView.mock.instances.at(-1)).toHaveAttribute(
      "id",
      "on-model-editor-bottom",
    );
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
});
