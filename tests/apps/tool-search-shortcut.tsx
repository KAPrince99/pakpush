import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToolSearchInput } from "@/features/apps/components/tool-search-input";

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("tool search shortcut", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows F, focuses on F, then shows Esc once text is entered", () => {
    render(<ToolSearchInput />);

    const input = screen.getByRole("searchbox", { name: /search tools/i });
    expect(screen.getByText("F")).toHaveAttribute("data-active");
    expect(screen.getByText("Esc")).not.toHaveAttribute("data-active");

    fireEvent.keyDown(window, { key: "f" });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "flat" } });
    expect(screen.getByText("Esc")).toHaveAttribute("data-active");
    expect(screen.getByText("F")).not.toHaveAttribute("data-active");

    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveValue("");
    expect(document.activeElement).not.toBe(input);
    expect(screen.getByText("F")).toHaveAttribute("data-active");
  });
});

