import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OnModelWorkspace } from "@/features/on-model/components/on-model-workspace";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

describe("on-model studio shell", () => {
  beforeEach(() => {
    useOnModelStore.getState().resetSession();
  });

  afterEach(() => {
    cleanup();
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
    useOnModelStore.setState({
      outputUrl: "https://example.com/look.jpg",
      generationStatus: "completed",
      hasGeneratedResult: true,
    });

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
    useOnModelStore.setState({ hasGeneratedResult: true });

    render(<OnModelWorkspace />);

    expect(screen.getByRole("button", { name: "Edit Model" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Top front" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Bottom front" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Top front" }));
    expect(useOnModelStore.getState().settingsSection).toBe("top");

    fireEvent.click(screen.getByRole("button", { name: "New project" }));

    expect(screen.queryByRole("button", { name: "Edit Model" })).toBeNull();
    expect(useOnModelStore.getState().hasGeneratedResult).toBe(false);
    expect(useOnModelStore.getState().selectedModelId).toBeNull();
  });
});
