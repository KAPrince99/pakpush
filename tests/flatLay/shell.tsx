import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FlatLayWorkspace } from "@/features/flat-lay/components/flat-lay-workspace";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";

describe("flat-lay studio shell", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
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
    useFlatLayStore.setState({
      outputUrl: "https://example.com/flat-lay.jpg",
      generationStatus: "completed",
      hasGeneratedResult: true,
    });

    render(<FlatLayWorkspace />);

    expect(screen.getByAltText("Generated flat-lay product photo")).toHaveAttribute(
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
    store.setGarmentFront("top", createUploadedGarment("top.jpg"));
    store.setGarmentBack("top", createUploadedPhoto("top-back.jpg"));
    useFlatLayStore.setState({ hasGeneratedResult: true });

    render(<FlatLayWorkspace />);

    expect(
      screen.getByRole("button", { name: "Edit Top front" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Top back" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Top front" }));
    expect(useFlatLayStore.getState().settingsSection).toBe("top");

    fireEvent.click(screen.getByRole("button", { name: "New project" }));

    expect(screen.queryByRole("button", { name: "Edit Top front" })).toBeNull();
    expect(useFlatLayStore.getState().hasGeneratedResult).toBe(false);
    expect(useFlatLayStore.getState().top.front).toBeNull();
  });

  it("shows Try again when generation fails", () => {
    useFlatLayStore.setState({
      generationStatus: "failed",
      generationError: "Unable to generate image.",
      outputUrl: null,
    });

    render(<FlatLayWorkspace />);

    expect(screen.getByText("Unable to generate image.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
