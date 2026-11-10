import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudioSamplePhotosSheet } from "@/features/studio-shell/components/studio-sample-photos-sheet";
import { StudioUploadTrigger } from "@/features/studio-shell/components/studio-upload-trigger";
import type { StudioSamplePhoto } from "@/features/studio-shell/sample-photos";

const SAMPLES: readonly StudioSamplePhoto[] = [
  {
    id: "sample-1",
    label: "Sample one",
    src: "/apps/showcase/flat-lay-1-input.jpg",
    alt: "Sample product photo",
  },
];

describe("StudioSamplePhotosSheet", () => {
  afterEach(() => {
    cleanup();
  });

  it("hides title and description when they are empty", () => {
    render(
      <StudioSamplePhotosSheet
        open
        samples={SAMPLES}
        remainingSlots={1}
        title=""
        description=""
        onClose={() => {}}
        onPickSample={() => {}}
        onPickDevice={() => {}}
      />,
    );

    expect(screen.queryByText("Add product photos")).toBeNull();
    expect(
      screen.queryByText("Try a preset photo or upload from your device."),
    ).toBeNull();
    expect(
      screen.getByRole("tab", { name: "Try a preset" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Upload from device" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("keeps a fixed dialog height class across tabs", () => {
    render(
      <StudioSamplePhotosSheet
        open
        samples={SAMPLES}
        remainingSlots={1}
        title=""
        description=""
        onClose={() => {}}
        onPickSample={() => {}}
        onPickDevice={() => {}}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Add photos" });
    expect(dialog.className).toContain("h-[min(85vh,42rem)]");

    fireEvent.click(screen.getByRole("tab", { name: "Upload from device" }));
    expect(dialog.className).toContain("h-[min(85vh,42rem)]");
  });
});

describe("StudioUploadTrigger sample sheet", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens the sample sheet without title or helper copy", () => {
    render(
      <StudioUploadTrigger
        label="Upload Images"
        samples={SAMPLES}
        onFiles={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Upload Images" }));

    expect(screen.getByRole("dialog", { name: "Add photos" })).toBeInTheDocument();
    expect(screen.queryByText("Add product photos")).toBeNull();
    expect(
      screen.queryByText("Try a preset photo or upload from your device."),
    ).toBeNull();
  });
});
