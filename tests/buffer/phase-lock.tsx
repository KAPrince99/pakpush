import {
  act,
  cleanup,
  fireEvent,
  render as renderUi,
  screen,
} from "@testing-library/react";
import { NextRequest } from "next/server";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { BUFFER_TAB_BLOCKED } from "@/features/buffer/constants";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import { BUFFER_OAUTH_COOKIES } from "@/lib/buffer/oauth";
import {
  isPublicImageUrl,
  queueBufferPostInputSchema,
} from "@/schemas/buffer/buffer.schema";
import {
  bufferPostSheetHookWrapper,
  bufferChannelsRefetch,
  bufferChannelsState,
  bufferConnectionRefetch,
  bufferConnectionState,
  defaultBufferChannel,
  notifyBufferMocks,
} from "@/tests/imageReference/helpers/bufferHook";
import {
  setCompletedImageReferenceLook,
  setMockActiveGeneration,
} from "@/tests/imageReference/helpers/generateHook";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () =>
    createMockTourPersistence({ dismissed: true }),
}));

const { completeBufferConnection, requireCurrentUser } = vi.hoisted(() => ({
  completeBufferConnection: vi.fn(),
  requireCurrentUser: vi.fn(),
}));

vi.mock("@/services/buffer", () => ({
  completeBufferConnection,
}));

vi.mock("@/services/users", () => ({
  requireCurrentUser,
}));

import { GET } from "@/app/api/buffer/callback/route";

// The post sheet reads the QueryClient (usage invalidation), so every render needs a provider.
function render(ui: ReactElement) {
  return renderUi(ui, { wrapper: bufferPostSheetHookWrapper });
}

function setDocumentVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
}

async function changeDocumentVisibility(state: "visible" | "hidden") {
  setDocumentVisibility(state);
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function callbackRequest(search: string, cookies?: Record<string, string>) {
  const request = new NextRequest(
    `https://localhost:3000/api/buffer/callback${search}`,
  );

  if (cookies) {
    for (const [name, value] of Object.entries(cookies)) {
      request.cookies.set(name, value);
    }
  }

  return request;
}

function finishedLook() {
  setCompletedImageReferenceLook();
}

describe("Buffer phase lock", () => {
  beforeEach(() => {
    bufferConnectionState.connected = false;
    bufferConnectionState.isPending = false;
    bufferConnectionState.isError = false;
    bufferConnectionRefetch.mockReset();
    bufferConnectionRefetch.mockImplementation(async () => {
      notifyBufferMocks();

      return {
        isError: bufferConnectionState.isError,
        data: { connected: bufferConnectionState.connected },
      };
    });
    bufferChannelsState.channels = [defaultBufferChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    bufferChannelsRefetch.mockReset();
    bufferChannelsRefetch.mockImplementation(async () => {
      notifyBufferMocks();

      return {
        isError: bufferChannelsState.isError,
        data: bufferChannelsState.channels,
      };
    });
    setDocumentVisibility("visible");
    useImageReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    window.history.replaceState({}, "", "/image-reference");
    completeBufferConnection.mockReset();
    requireCurrentUser.mockReset();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    completeBufferConnection.mockResolvedValue({ id: "connection-1" });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens Buffer approval in a new tab when nothing is connected", () => {
    const assign = vi.fn();
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockImplementation(open);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));

    expect(open).toHaveBeenCalledWith("/api/buffer/connect", "_blank");
    expect(assign).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/image-reference");
  });

  it("sends Allow to Buffer's channel page", async () => {
    const response = await GET(
      callbackRequest("?code=ticket&state=state-1", {
        [BUFFER_OAUTH_COOKIES.state]: "state-1",
        [BUFFER_OAUTH_COOKIES.verifier]: "verifier-1",
        [BUFFER_OAUTH_COOKIES.userId]: "user-1",
      }),
    );
    const location = response.headers.get("location") ?? "";

    expect(completeBufferConnection).toHaveBeenCalledWith("user-1", {
      code: "ticket",
      codeVerifier: "verifier-1",
    });
    expect(location).toBe(BUFFER_CHANNELS_URL);
    expect(location).not.toContain("image-reference");
  });

  it("opens Buffer's channel page when a connection has no social account", () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];
    finishedLook();
    const assign = vi.fn();
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockImplementation(open);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(open).toHaveBeenCalledWith(BUFFER_CHANNELS_URL, "_blank");
    expect(assign).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/image-reference");
  });

  it("opens the post form on the studio when an account and a look are ready", () => {
    bufferConnectionState.connected = true;
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window, "open").mockImplementation(open);
    finishedLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(open).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
  });

  it("learns the saved connection while the Buffer tab is open", async () => {
    const assign = vi.fn();
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    finishedLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];

    await changeDocumentVisibility("hidden");

    expect(bufferConnectionRefetch).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Post to socials" })).toHaveAttribute(
      "data-buffer-status",
      "connected_no_channels",
    );
    expect(assign).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/image-reference");
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("shows the unfinished account step when they return before an account exists", async () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];
    finishedLook();
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await changeDocumentVisibility("visible");

    expect(
      screen.getByRole("dialog", { name: "Return to pakpush" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("opens the post form only after the return check confirms an account", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    finishedLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));
    bufferConnectionState.connected = true;

    await changeDocumentVisibility("hidden");

    expect(bufferChannelsRefetch).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();

    await changeDocumentVisibility("visible");

    expect(bufferChannelsRefetch).toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
  });

  it("stays on the studio when the new tab is blocked", () => {
    const assign = vi.fn();
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockReturnValue(null);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));

    expect(assign).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/image-reference");
    expect(
      screen.getByText(BUFFER_TAB_BLOCKED),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("keeps a local preview out of the queue", () => {
    bufferConnectionState.connected = true;
    setCompletedImageReferenceLook("/dummy/front.jpeg");

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(isPublicImageUrl("/dummy/front.jpeg")).toBe(false);
    expect(
      queueBufferPostInputSchema.safeParse({
        caption: "Look 1",
        channelId: "channel-1",
        imageUrls: ["/dummy/front.jpeg"],
        mode: "now",
      }).success,
    ).toBe(false);
    expect(screen.getByRole("button", { name: "Post now" })).toBeDisabled();
  });
});
