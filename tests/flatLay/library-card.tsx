import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LibraryCard } from "@/features/library/components/library-card";
import { createLibraryFlatLayItem } from "@/tests/library/helpers/fixtures";

const item = createLibraryFlatLayItem({
  outputUrl: "https://example.com/flat-lay.jpg",
  generation: {
    ...createLibraryFlatLayItem().generation,
    outputUrl: "https://example.com/flat-lay.jpg",
    topFrontUrl: "https://example.com/top.jpg",
    topBackUrl: null,
    projectId: null,
    productCategory: null,
    productType: null,
  },
});

describe("flat-lay library card", () => {
  afterEach(() => {
    cleanup();
  });

  it("links a completed flat lay to its library detail", () => {
    render(
      <LibraryCard
        item={item}
        selected={false}
        selectionActive={false}
        onToggleSelect={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: /view flat lay/i })).toHaveAttribute(
      "href",
      `/library/flat-lay/${item.id}`,
    );
    expect(screen.getByText(/1 product/i)).toBeInTheDocument();
    expect(screen.getByAltText("Generated Flat Lay")).toHaveAttribute(
      "src",
      "https://example.com/flat-lay.jpg",
    );
  });
});
