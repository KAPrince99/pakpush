import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppsPage } from "@/features/apps/components/apps-page";

const navigation = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useSearchParams: () => navigation.searchParams,
}));

describe("apps tool filters", () => {
  beforeEach(() => {
    navigation.searchParams = new URLSearchParams();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows image and career sections on All Tools", () => {
    render(<AppsPage />);

    expect(
      screen.getByRole("heading", { name: "Image Tools" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Career Tools" }),
    ).toBeInTheDocument();
  });

  it("hides career tools on the Image Tools tab", () => {
    render(<AppsPage />);

    fireEvent.click(screen.getByRole("tab", { name: "Image Tools" }));

    expect(screen.getByRole("tab", { name: "Image Tools" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.queryByRole("heading", { name: "Career Tools" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Image Tools" }),
    ).toBeInTheDocument();
  });

  it("shows the coming-soon message on the Video Tools tab", () => {
    render(<AppsPage />);

    fireEvent.click(screen.getByRole("tab", { name: "Video Tools" }));

    expect(screen.getByText("Video Tools are coming Soon")).toBeInTheDocument();
  });

  it("filters tools by the q search param", () => {
    navigation.searchParams = new URLSearchParams("q=resume");
    render(<AppsPage />);

    expect(screen.getByRole("link", { name: /applyai/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /on-model/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Image Tools" }),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing matches", () => {
    navigation.searchParams = new URLSearchParams("q=zzzz-no-match");
    render(<AppsPage />);

    expect(screen.getByText("No tools match")).toBeInTheDocument();
  });
});
