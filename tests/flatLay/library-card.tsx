import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LibraryCard } from "@/features/library/components/library-card";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

const generation: FlatLayGeneration = {
  id: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
  user_id: "user-1",
  project_id: null,
  top_front_url: "https://example.com/top.jpg",
  top_back_url: null,
  bottom_front_url: null,
  bottom_back_url: null,
  status: "completed",
  stage: "saving",
  output_url: "https://example.com/flat-lay.jpg",
  error: null,
  error_code: null,
  product_category: null,
  product_type: null,
  recommended_presentation: null,
  detection_confidence: null,
  detection_json: null,
  created_at: "2026-10-30T12:00:00.000Z",
  updated_at: "2026-10-30T12:00:00.000Z",
  completed_at: "2026-10-30T12:00:00.000Z",
};

describe("flat-lay library card", () => {
  afterEach(() => {
    cleanup();
  });

  it("links a completed flat lay to its library detail", () => {
    render(
      <LibraryCard
        item={{
          kind: "flat-lay",
          id: generation.id,
          created_at: generation.created_at,
          output_url: generation.output_url!,
          generation,
        }}
        selected={false}
        selectionActive={false}
        onToggleSelect={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: /view flat lay/i })).toHaveAttribute(
      "href",
      `/library/flat-lay/${generation.id}`,
    );
    expect(screen.getByText(/Top/)).toBeInTheDocument();
    expect(screen.getByAltText("Generated Flat Lay")).toHaveAttribute(
      "src",
      "https://example.com/flat-lay.jpg",
    );
  });
});
