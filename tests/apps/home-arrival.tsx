import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetHomeArrivalPlayed } from "@/features/apps/arrival";
import { writePersistedAgentMode } from "@/features/apps/agent-mode-persist";
import { AppsPage } from "@/features/apps/components/apps-page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/hooks/on-model-generations/use-on-model-generation", () => ({
  useOnModelGeneration: () => ({ data: null }),
}));

function cardShell() {
  return screen
    .getByRole("heading", {
      level: 2,
      name: "Create Flat lay products, sell instantly",
    })
    .closest("section")
    ?.querySelector(".apps-arrive");
}

describe("Home arrival", () => {
  beforeEach(() => {
    resetHomeArrivalPlayed();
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

  it("plays the fade-in on the first Home visit in the tab", () => {
    render(<AppsPage />);

    expect(cardShell()).not.toBeNull();
  });

  it("skips the fade-in when Home is opened again in the same tab", () => {
    const firstVisit = render(<AppsPage />);
    firstVisit.unmount();

    render(<AppsPage />);

    expect(cardShell()).toBeNull();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
  });

  it("keeps the Home page in the browser for the rest of the tab", () => {
    const source = readFileSync(
      path.join(process.cwd(), "app/(app)/(shell)/apps/page.tsx"),
      "utf8",
    );

    expect(source).toContain(
      "export const unstable_dynamicStaleTime = 31536000",
    );
  });
});
