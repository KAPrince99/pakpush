import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlatLayControls } from "@/features/flat-lay/components/flat-lay-controls";
import { FlatLaySetupEditor } from "@/features/flat-lay/components/flat-lay-setup-editor";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  createImageFile,
  createUploadedGarment,
} from "@/tests/imageReference/helpers/fixtures";

describe("flat-lay editor", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:flat-lay");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps Generate off until a top front is ready", () => {
    render(<FlatLayControls />);
    const generate = () => screen.getByRole("button", { name: "Generate" });

    expect(generate()).toBeDisabled();
    expect(
      screen.getByText("Add a top front to generate a flat lay."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Add a top front to generate a flat lay. Back view is optional."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Bottom")).toBeNull();

    act(() => {
      useFlatLayStore
        .getState()
        .setGarmentFront("top", createUploadedGarment("top.jpg"));
    });

    expect(generate()).toBeEnabled();
    expect(screen.getByText("Ready to generate")).toBeInTheDocument();

    fireEvent.click(generate());
    expect(useFlatLayStore.getState().generationStatus).toBe("idle");
  });

  it("uploads a top front from the setup editor", () => {
    render(<FlatLaySetupEditor />);

    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    expect(input).not.toBeNull();

    fireEvent.change(input!, {
      target: { files: [createImageFile("shirt.jpg")] },
    });

    expect(useFlatLayStore.getState().top.front?.fileName).toBe("shirt.jpg");
    expect(useFlatLayStore.getState().top.front?.confirmed).toBe(true);
  });

  it("shows the change box after a result", () => {
    useFlatLayStore.setState({ hasGeneratedResult: true });
    render(<FlatLayControls />);

    expect(screen.getByLabelText("What should change?")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("What should change?"), {
      target: { value: "softer shadows" },
    });
    expect(useFlatLayStore.getState().changePrompt).toBe("softer shadows");
  });
});
