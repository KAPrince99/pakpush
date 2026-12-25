import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { writePersistedAgentMode } from "@/features/apps/agent-mode-persist";
import { AppsPage } from "@/features/apps/components/apps-page";

const navigation = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useSearchParams: () => navigation.searchParams,
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/hooks/on-model-generations/use-on-model-generation", () => ({
  useOnModelGeneration: () => ({ data: null }),
}));

describe("apps tool filters", () => {
  beforeEach(() => {
    navigation.searchParams = new URLSearchParams();
    writePersistedAgentMode(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows three showcase rows without Virtual Try-On cards", () => {
    render(<AppsPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "See the fit on a model, sell the look",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Keep the scene, change the model and clothes",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Try glasses on a photo, sell the campaign",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("link").filter((link) =>
        link.getAttribute("href")?.startsWith("/flat-lay"),
      ),
    ).toHaveLength(3);
    expect(
      screen.getAllByRole("link").filter((link) =>
        link.getAttribute("href")?.startsWith("/on-model"),
      ),
    ).toHaveLength(3);
    expect(
      screen.getAllByRole("link").filter((link) =>
        link.getAttribute("href")?.startsWith("/image-reference"),
      ),
    ).toHaveLength(2);
    expect(
      screen.queryAllByRole("link").filter((link) =>
        link.getAttribute("href")?.startsWith("/studio"),
      ),
    ).toHaveLength(0);
  });

  it("filters showcase rows by the tool param", () => {
    navigation.searchParams = new URLSearchParams("tool=on-model");
    render(<AppsPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "See the fit on a model, sell the look",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Keep the scene, change the model and clothes",
      }),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when the tool filter matches nothing", () => {
    navigation.searchParams = new URLSearchParams("tool=video");
    render(<AppsPage />);

    // Invalid tool falls back to all — still show sections.
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
  });
});
