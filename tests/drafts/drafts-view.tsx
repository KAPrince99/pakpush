import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DESTINATIONS } from "@/components/layout/app-sidebar/constants";
import { DraftsView } from "@/features/drafts/components/drafts-view";
import { APP_ROUTES, isProtectedRoute } from "@/features/auth/constants";
import {
  defaultBufferChannel,
  notifyBufferMocks,
  prepareContentDraftDeleteCalls,
  prepareContentDraftsState,
  type MockPrepareContentDraft,
} from "@/tests/imageReference/helpers/bufferHook";

vi.mock("@/features/buffer/components/buffer-post-sheet", () => ({
  BufferPostSheet: ({
    initialDraft,
    onClose,
  }: {
    initialDraft?: { channels: Record<string, { caption: string }> } | null;
    onClose: () => void;
  }) => {
    const caption = initialDraft
      ? Object.values(initialDraft.channels)[0]?.caption
      : "";

    return (
      <div role="dialog" aria-label="Post to Buffer">
        <p>{caption}</p>
        <button type="button" onClick={onClose}>
          Close sheet
        </button>
      </div>
    );
  },
}));

const IMAGE = "https://cdn.example.com/draft-look.jpg";

function sampleDraft(
  overrides?: Partial<MockPrepareContentDraft>,
): MockPrepareContentDraft {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    userId: "22222222-2222-4222-8222-222222222222",
    status: "draft",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    selectedChannelIds: [defaultBufferChannel.id],
    editSeparately: false,
    channels: {
      [defaultBufferChannel.id]: {
        imageUrls: [IMAGE],
        caption: "Linen shirt on Amani",
        format: "post",
        music: false,
        firstComment: "",
        collaborators: "",
        mode: "now",
        scheduledAt: "",
      },
    },
    productId: null,
    ...overrides,
  };
}

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("Drafts sidebar and page", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    prepareContentDraftsState.drafts = [];
    prepareContentDraftsState.isPending = false;
    prepareContentDraftsState.isError = false;
    prepareContentDraftDeleteCalls.length = 0;
    notifyBufferMocks();
  });

  it("adds Drafts to the sidebar and protects the route", () => {
    expect(DESTINATIONS.some((item) => item.href === APP_ROUTES.drafts)).toBe(
      true,
    );
    expect(DESTINATIONS.some((item) => item.label === "Chat")).toBe(false);
    expect(isProtectedRoute(APP_ROUTES.drafts)).toBe(true);
  });

  it("shows an empty state", () => {
    renderWithQuery(<DraftsView />);

    expect(screen.getByRole("heading", { name: "Drafts" })).toBeInTheDocument();
    expect(screen.getByText("No saved drafts yet.")).toBeInTheDocument();
  });

  it("lists a saved draft and opens it in the Buffer sheet", async () => {
    prepareContentDraftsState.drafts = [sampleDraft()];
    notifyBufferMocks();
    renderWithQuery(<DraftsView />);

    expect(screen.getByText("Linen shirt on Amani")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Linen shirt on Amani/ }));

    await waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: "Post to Buffer" }),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("dialog", { name: "Post to Buffer" }),
    ).toHaveTextContent("Linen shirt on Amani");
  });

  it("deletes a saved draft", async () => {
    prepareContentDraftsState.drafts = [sampleDraft()];
    notifyBufferMocks();
    renderWithQuery(<DraftsView />);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(prepareContentDraftDeleteCalls).toContain(
        "11111111-1111-4111-8111-111111111111",
      );
    });
    expect(screen.getByText("No saved drafts yet.")).toBeInTheDocument();
  });
});
