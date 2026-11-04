import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlatLayControls } from "@/features/flat-lay/components/flat-lay-controls";
import { FlatLaySetupEditor } from "@/features/flat-lay/components/flat-lay-setup-editor";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  createImageFile,
  createUploadedGarment,
} from "@/tests/imageReference/helpers/fixtures";
import {
  resetMockFlatLayStudioGenerate,
  setMockFlatLayStudioGenerate,
} from "@/tests/flatLay/helpers/generateHook";

describe("flat-lay editor", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
    resetMockFlatLayStudioGenerate();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:flat-lay");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps Generate off until a product photo is ready", () => {
    render(<FlatLayControls />);
    const generate = () => screen.getByRole("button", { name: "Generate" });

    expect(generate()).toBeDisabled();
    expect(
      screen.getByText("Upload a product photo to generate a studio shot."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Turn your product photos into professional product images.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Bottom")).toBeNull();
    expect(screen.queryByText("Top")).toBeNull();

    act(() => {
      useFlatLayStore
        .getState()
        .setGarmentFront("top", createUploadedGarment("product.jpg"));
    });

    expect(generate()).toBeEnabled();
    expect(screen.getByText("Ready to generate")).toBeInTheDocument();

    fireEvent.click(generate());
    expect(useFlatLayStore.getState().activeGenerationId).toBeNull();
  });

  it("uploads a product photo from the setup editor", () => {
    render(<FlatLaySetupEditor />);

    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    expect(input).not.toBeNull();

    fireEvent.change(input!, {
      target: { files: [createImageFile("bag.jpg")] },
    });

    expect(useFlatLayStore.getState().top.front?.fileName).toBe("bag.jpg");
    expect(useFlatLayStore.getState().top.front?.confirmed).toBe(true);
  });

  it("shows the change box after a result", () => {
    setMockFlatLayStudioGenerate({ hasGeneratedResult: true });
    useFlatLayStore.setState({ activeGenerationId: "gen-1" });
    render(<FlatLayControls />);

    expect(screen.getByLabelText("What should change?")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("What should change?"), {
      target: { value: "softer shadows" },
    });
    expect(useFlatLayStore.getState().changePrompt).toBe("softer shadows");
  });
});
