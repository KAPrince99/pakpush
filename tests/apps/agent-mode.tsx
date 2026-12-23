import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { writePersistedAgentMode } from "@/features/apps/agent-mode-persist";
import { AgentModeSwitch } from "@/features/apps/components/agent-mode-switch";
import { AppsPage } from "@/features/apps/components/apps-page";
import { ShellToolTabs } from "@/components/layout/shell-tool-tabs";

const navigation = vi.hoisted(() => ({
  pathname: "/apps",
  searchParams: new URLSearchParams(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.searchParams,
  useRouter: () => ({ replace: navigation.replace }),
}));

describe("Home agent mode", () => {
  beforeEach(() => {
    navigation.pathname = "/apps";
    navigation.searchParams = new URLSearchParams();
    navigation.replace.mockReset();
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

  it("shows Agent mode next to Home tabs", () => {
    render(<ShellToolTabs />);

    expect(screen.getByRole("tablist", { name: "Tool types" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Agent mode" })).toBeInTheDocument();
  });

  it("hides Agent mode on Library", () => {
    navigation.pathname = "/library";
    render(<ShellToolTabs />);

    expect(screen.getByRole("tablist", { name: "Tool types" })).toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: "Agent mode" }),
    ).not.toBeInTheDocument();
  });

  it("turns agent mode on in the Home URL and keeps the tool filter", () => {
    navigation.searchParams = new URLSearchParams("tool=on-model");
    render(<AgentModeSwitch />);

    fireEvent.click(screen.getByRole("switch", { name: "Agent mode" }));

    expect(navigation.replace).toHaveBeenCalledWith(
      "/apps?tool=on-model&mode=agent",
      { scroll: false },
    );
    expect(document.cookie).toContain("pakpush-agent-mode=1");
  });

  it("keeps chat open on Home after leaving and coming back without the query", () => {
    writePersistedAgentMode(true);
    navigation.searchParams = new URLSearchParams();
    render(<AppsPage />);

    expect(screen.getByRole("heading", { name: "Agent" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).not.toBeInTheDocument();
  });

  it("replaces tools cards with the chat shell", () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    render(<AppsPage />);

    expect(screen.getByRole("heading", { name: "Agent" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
  });

  it("sends a local chat message without leaving the page", () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    render(<AppsPage />);

    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Dress Amani in the linen shirt" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(
      screen.getByText("Dress Amani in the linen shirt"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).not.toBeInTheDocument();
  });

  it("turns agent mode off and clears the persisted switch", () => {
    writePersistedAgentMode(true);
    navigation.searchParams = new URLSearchParams("mode=agent");
    render(<AgentModeSwitch />);

    fireEvent.click(screen.getByRole("switch", { name: "Agent mode" }));

    expect(navigation.replace).toHaveBeenCalledWith("/apps", { scroll: false });
    expect(document.cookie).not.toContain("pakpush-agent-mode=1");
  });

  it("restores tools cards when agent mode is off", () => {
    render(<AppsPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Agent" })).not.toBeInTheDocument();
  });
});
