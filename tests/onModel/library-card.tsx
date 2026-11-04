import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LibraryCard } from "@/features/library/components/library-card";
import { createLibraryOnModelItem } from "@/tests/library/helpers/fixtures";

const item = createLibraryOnModelItem({
  outputUrl: "https://example.com/look.jpg",
  generation: {
    ...createLibraryOnModelItem().generation,
    outputUrl: "https://example.com/look.jpg",
    outputBackUrl: null,
    outputChoice: "front",
    modelSource: "preset",
    modelRef: "amani",
    modelImageUrl: "/models/Amani.png",
    topFrontUrl: "https://example.com/top.jpg",
    bottomFrontUrl: "https://example.com/bottom.jpg",
    bottomBackUrl: null,
    projectId: null,
  },
});

describe("on-model library card", () => {
  afterEach(() => {
    cleanup();
  });

  it("links a completed full-body photo to its library detail", () => {
    render(
      <LibraryCard
        item={item}
        selected={false}
        selectionActive={false}
        onToggleSelect={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: /view on-model/i })).toHaveAttribute(
      "href",
      `/library/on-model/${item.id}`,
    );
    expect(screen.getByText(/Amani/)).toBeInTheDocument();
    expect(screen.getByAltText("Generated On-Model")).toHaveAttribute(
      "src",
      "https://example.com/look.jpg",
    );
  });
});
