import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { writePersistedAgentMode } from "@/features/apps/agent-mode-persist";
import { AppsPage } from "@/features/apps/components/apps-page";
import { GENERATION_APPS } from "@/features/apps/constants";
import { APP_ROUTES } from "@/features/auth/constants";

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/hooks/on-model-generations/use-on-model-generation", () => ({
  useOnModelGeneration: () => ({ data: null }),
}));

describe("on-model app catalog", () => {
  beforeEach(() => {
    writePersistedAgentMode(false);
  });

  afterEach(() => {
    cleanup();
  });

  it("lists On-Model as a live image tool", () => {
    const app = GENERATION_APPS.find((item) => item.id === "on-model");

    expect(app).toMatchObject({
      title: "On-Model",
      href: APP_ROUTES.onModel,
      status: "live",
      medium: "image",
    });
    expect(GENERATION_APPS.some((item) => item.id === "on-model")).toBe(true);
  });

  it("shows an On-Model link on the apps page", () => {
    render(<AppsPage />);

    expect(
      screen.queryByRole("tab", { name: "All Tools" }),
    ).not.toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: /on-model/i });

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "/on-model");
    }
  });

  it("lists Virtual Try-On after Image Reference for explore tools", () => {
    const ids = GENERATION_APPS.map((item) => item.id);

    expect(ids.indexOf("virtual-try-on")).toBeGreaterThan(
      ids.indexOf("image-reference"),
    );
    expect(GENERATION_APPS.find((item) => item.id === "virtual-try-on")).toMatchObject({
      title: "Virtual Try-On",
      href: APP_ROUTES.studio,
      status: "live",
      medium: "image",
      listed: true,
    });
  });

  it("does not show Virtual Try-On cards on the apps page", () => {
    render(<AppsPage />);

    expect(
      screen.queryByRole("link", { name: /virtual try-on/i }),
    ).not.toBeInTheDocument();
  });
});
