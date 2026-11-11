import { resetMockUsageSummary } from "@/tests/usage/helpers/mock-usage-summary";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlatLayControls } from "@/features/flat-lay/components/flat-lay-controls";
import { FlatLaySetupEditor } from "@/features/flat-lay/components/flat-lay-setup-editor";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import type { FlatLayProductPhoto } from "@/features/flat-lay/types";
import { createImageFile, createUploadedPhoto } from "@/tests/imageReference/helpers/fixtures";
import {
  resetMockFlatLayStudioGenerate,
  setMockFlatLayStudioGenerate,
} from "@/tests/flatLay/helpers/generateHook";

function createProductPhoto(name = "product.jpg"): FlatLayProductPhoto {
  return {
    ...createUploadedPhoto(name),
    id: crypto.randomUUID(),
    confirmed: true,
  };
}

describe("flat-lay editor", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
    resetMockFlatLayStudioGenerate();
    resetMockUsageSummary();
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

    expect(screen.getByText("2 Credits")).toBeInTheDocument();
    expect(generate()).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Upload Images" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Select Background" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Bottom")).toBeNull();
    expect(screen.queryByText("Top")).toBeNull();

    act(() => {
      useFlatLayStore.getState().addProductPhotos([createProductPhoto("product.jpg")]);
    });

    expect(generate()).toBeEnabled();

    fireEvent.click(generate());
    expect(useFlatLayStore.getState().activeGenerationId).toBeNull();
  });

  it("uploads a product photo from the setup editor without showing thumbs there", () => {
    render(<FlatLaySetupEditor />);

    expect(
      screen.getByRole("button", { name: "Upload Images" }),
    ).toBeInTheDocument();

    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    expect(input).not.toBeNull();

    fireEvent.change(input!, {
      target: { files: [createImageFile("bag.jpg")] },
    });

    expect(useFlatLayStore.getState().productPhotos[0]?.fileName).toBe(
      "bag.jpg",
    );
    expect(useFlatLayStore.getState().productPhotos[0]?.confirmed).toBe(true);
    expect(useFlatLayStore.getState().outputMode).toBe("single");
    expect(screen.queryByAltText("bag.jpg")).toBeNull();
  });

  it("asks for separate or combined after multiple uploads", () => {
    render(<FlatLaySetupEditor />);

    act(() => {
      useFlatLayStore.getState().addProductPhotos([
        createProductPhoto("a.jpg"),
        createProductPhoto("b.jpg"),
      ]);
    });

    expect(screen.getByRole("radio", { name: "Separate" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Combined" })).toBeInTheDocument();
    expect(useFlatLayStore.getState().outputMode).toBeNull();

    fireEvent.click(screen.getByRole("radio", { name: "Combined" }));
    expect(useFlatLayStore.getState().outputMode).toBe("combined");
  });

  it("opens the background sheet from Select Background", () => {
    render(<FlatLaySetupEditor />);

    expect(useFlatLayStore.getState().backgroundSheetOpen).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Select Background" }));
    expect(useFlatLayStore.getState().backgroundSheetOpen).toBe(true);
  });

  it("shows completion checks after upload and background selection", () => {
    const { rerender } = render(<FlatLaySetupEditor />);

    expect(
      screen.getByRole("button", { name: "Upload Images" }).querySelector("svg"),
    ).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Select Background" })
        .querySelector("svg"),
    ).toBeNull();

    act(() => {
      useFlatLayStore.getState().addProductPhotos([createProductPhoto("a.jpg")]);
      useFlatLayStore.getState().setBackgroundPreset("soft_grey");
    });
    rerender(<FlatLaySetupEditor />);

    expect(
      screen.getByRole("button", { name: "Upload Images" }).querySelector("svg"),
    ).not.toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Select Background" })
        .querySelector("svg"),
    ).not.toBeNull();
  });

  it("shows the change box after a result", () => {
    setMockFlatLayStudioGenerate({ hasGeneratedResult: true });
    useFlatLayStore.setState({ activeGenerationId: "gen-1" });
    render(<FlatLayControls />);

    expect(
      screen.getByLabelText("Describe what you want to change"),
    ).toBeInTheDocument();

    fireEvent.change(
      screen.getByLabelText("Describe what you want to change"),
      {
        target: { value: "softer shadows" },
      },
    );
    expect(useFlatLayStore.getState().changePrompt).toBe("softer shadows");
  });
});
