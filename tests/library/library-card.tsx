import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LibraryCard } from "@/features/library/components/library-card";
import {
  createLibraryImageReferenceItem,
  createLibraryTryOnItem,
} from "@/tests/library/helpers/fixtures";

describe("library card links", () => {
  afterEach(() => {
    cleanup();
  });

  it("links a try-on view to its saved look", () => {
    const item = createLibraryTryOnItem();

    render(
      <LibraryCard
        item={item}
        selected={false}
        selectionActive={false}
        onToggleSelect={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: /view .* try-on/i })).toHaveAttribute(
      "href",
      `/library/try-on/${item.id}`,
    );
    expect(screen.getByAltText(/try-on/i)).toHaveAttribute("src", item.outputUrl);
  });

  it("links an image reference view to its saved look", () => {
    const item = createLibraryImageReferenceItem();

    render(
      <LibraryCard
        item={item}
        selected={false}
        selectionActive={false}
        onToggleSelect={() => {}}
      />,
    );

    expect(
      screen.getByRole("link", { name: /view image reference/i }),
    ).toHaveAttribute("href", `/library/image-reference/${item.id}`);
    expect(screen.getByAltText("Generated Image Reference")).toHaveAttribute(
      "src",
      item.outputUrl,
    );
  });
});
