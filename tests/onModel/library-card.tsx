import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LibraryCard } from "@/features/library/components/library-card";
import type { OnModelGeneration } from "@/types/on-model-generation";

const generation: OnModelGeneration = {
  id: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
  user_id: "user-1",
  project_id: null,
  model_ref: "amani",
  model_source: "preset",
  model_image_url: "/models/Amani.png",
  top_front_url: "https://example.com/top.jpg",
  top_back_url: null,
  bottom_front_url: "https://example.com/bottom.jpg",
  bottom_back_url: null,
  status: "completed",
  stage: "saving",
  output_url: "https://example.com/look.jpg",
  output_back_url: null,
  output_choice: "front",
  error: null,
  error_code: null,
  created_at: "2026-10-30T12:00:00.000Z",
  updated_at: "2026-10-30T12:00:00.000Z",
  completed_at: "2026-10-30T12:00:00.000Z",
};

describe("on-model library card", () => {
  afterEach(() => {
    cleanup();
  });

  it("links a completed full-body photo to its library detail", () => {
    render(
      <LibraryCard
        item={{
          kind: "on-model",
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

    expect(screen.getByRole("link", { name: /view on-model/i })).toHaveAttribute(
      "href",
      `/library/on-model/${generation.id}`,
    );
    expect(screen.getByText(/Amani/)).toBeInTheDocument();
    expect(screen.getByAltText("Generated On-Model")).toHaveAttribute(
      "src",
      "https://example.com/look.jpg",
    );
  });
});
