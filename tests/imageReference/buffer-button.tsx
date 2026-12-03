import {
  act,
  cleanup,
  fireEvent,
  render as renderUi,
  screen,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BUFFER_CHECK_MESSAGE,
  BUFFER_TAB_BLOCKED,
} from "@/features/buffer/constants";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import {
  bufferPostSheetHookWrapper,
  bufferChannelsRefetch,
  bufferChannelsState,
  bufferConnectionRefetch,
  bufferConnectionState,
  bufferLatestPublishState,
  bufferPostAgainCalls,
  bufferQueueCalls,
  bufferQueuePayloads,
  bufferQueueState,
  defaultBufferChannel,
  notifyBufferMocks,
  releaseBufferQueue,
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

describe("Buffer button", () => {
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
    bufferQueueState.hold = false;
    bufferQueueState.failChannelIds = [];
    bufferQueueState.unknownChannelIds = [];
    bufferQueueState.throwChannelIds = [];
    bufferLatestPublishState.publish = null;
    bufferLatestPublishState.isPending = false;
    bufferLatestPublishState.isError = false;
    bufferPostAgainCalls.length = 0;
    bufferQueueCalls.length = 0;
    bufferQueuePayloads.length = 0;
    releaseBufferQueue();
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
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("opens Buffer approval in a new tab", () => {
    const assign = vi.fn();
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockImplementation(open);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(assign).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Opens in a new tab.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));
    expect(open).toHaveBeenCalledWith("/api/buffer/connect", "_blank");
    expect(assign).not.toHaveBeenCalled();
  });

  it("stays on the studio when the new tab is blocked", () => {
    const assign = vi.fn();
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockReturnValue(null);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));

    expect(assign).not.toHaveBeenCalled();
    expect(
      screen.getByText(BUFFER_TAB_BLOCKED),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("opens Buffer's channel page when no social account is connected", () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];
    setCompletedImageReferenceLook();
    const assign = vi.fn();
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window.location, "assign").mockImplementation(assign);
    vi.spyOn(window, "open").mockImplementation(open);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(
      screen.getByRole("dialog", { name: "Select your social accounts" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(open).toHaveBeenCalledWith(
      "https://publish.buffer.com/settings/channels",
      "_blank",
    );
    expect(assign).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/image-reference");
  });

  it("stays on the studio when the Buffer step is closed", () => {
    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("mutes Post when Buffer is connected and no look is ready", () => {
    bufferConnectionState.connected = true;

    render(<ImageReferenceStudioToolbar />);
    const post = screen.getByRole("button", { name: "Post to socials" });

    expect(post).toBeDisabled();
    expect(post.className).toContain("text-muted");
    expect(
      screen.queryByText("Generate a look, then post it."),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps Post active when Buffer is not connected and no look is ready", () => {
    render(<ImageReferenceStudioToolbar />);
    const post = screen.getByRole("button", { name: "Post to socials" });

    expect(post).toBeEnabled();
    expect(post.className).toContain("bg-emerald-600");
  });

  it("shows Buffer is connected, then closes after two seconds", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=connected");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", { name: "Buffer is connected." }),
    ).toBeInTheDocument();
    expect(window.location.search).not.toContain("buffer");

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(
      screen.queryByRole("dialog", { name: "Buffer is connected." }),
    ).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it("keeps a denied Buffer visit open until it is closed", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=denied");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", { name: "Buffer was not connected." }),
    ).toBeInTheDocument();
    expect(window.location.search).not.toContain("buffer");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("dialog", { name: "Buffer was not connected." }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("keeps a failed Buffer visit open until it is closed", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=error");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", {
        name: "Buffer could not be connected. Try again.",
      }),
    ).toBeInTheDocument();
    expect(window.location.search).not.toContain("buffer");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("dialog", {
        name: "Buffer could not be connected. Try again.",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("says the Buffer page expired and can start again", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=expired");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", {
        name: "That Buffer page expired. Start again from Post to socials.",
      }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("dialog", {
        name: "That Buffer page expired. Start again from Post to socials.",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("keeps the expired words when a Buffer key is already saved", () => {
    bufferConnectionState.connected = true;
    window.history.replaceState({}, "", "/image-reference?buffer=expired");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", {
        name: "That Buffer page expired. Start again from Post to socials.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Buffer is connected." }),
    ).not.toBeInTheDocument();
  });

  it("says to start again from this tab when another visit replaced the ticket", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=mismatch");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", {
        name: "Start Post to socials again from this tab.",
      }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("dialog", {
        name: "Start Post to socials again from this tab.",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("shows the green check when a failed return still has a saved key", () => {
    bufferConnectionState.connected = true;
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=error");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", { name: "Buffer is connected." }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Buffer could not be connected. Try again."),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.queryByRole("dialog", { name: "Buffer is connected." }),
    ).not.toBeInTheDocument();
  });

  it("says Buffer is still connected when they say no and a key is saved", () => {
    bufferConnectionState.connected = true;
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/image-reference?buffer=denied");

    render(<ImageReferenceStudioToolbar />);

    expect(
      screen.getByRole("dialog", { name: "Buffer is still connected." }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Buffer was not connected."),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("dialog", { name: "Buffer is still connected." }),
    ).toBeInTheDocument();
  });

  it("waits for the key check before calling a return a failure", () => {
    bufferConnectionState.isPending = true;
    window.history.replaceState({}, "", "/image-reference?buffer=error");

    render(<ImageReferenceStudioToolbar />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.location.search).not.toContain("buffer");
  });

  it("keeps Post available when Buffer cannot be checked", async () => {
    bufferConnectionState.isError = true;
    bufferConnectionRefetch.mockResolvedValue({
      isError: true,
      data: undefined,
    });

    render(<ImageReferenceStudioToolbar />);
    const post = screen.getByRole("button", { name: "Post to socials" });

    expect(post).toBeEnabled();
    expect(
      screen.getByRole("dialog", {
        name: BUFFER_CHECK_MESSAGE,
      }),
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(post);
    });

    expect(bufferConnectionRefetch).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("dialog", {
        name: BUFFER_CHECK_MESSAGE,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Connect your social accounts" }),
    ).not.toBeInTheDocument();
  });

  it("opens the Buffer step when a retry finds no key", async () => {
    bufferConnectionState.isError = true;
    bufferConnectionRefetch.mockResolvedValue({
      isError: false,
      data: { connected: false },
    });

    render(<ImageReferenceStudioToolbar />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    });

    expect(
      screen.queryByRole("dialog", {
        name: BUFFER_CHECK_MESSAGE,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
  });

  it("opens the Buffer composer when a result is ready", () => {
    bufferConnectionState.connected = true;
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window, "open").mockImplementation(open);
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(open).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
    expect(screen.getByLabelText("Caption")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Generated image to post" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Instagram · Instagram" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Add more channels" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add more channels" }));
    expect(open).toHaveBeenCalledWith(BUFFER_CHANNELS_URL, "_blank");
    expect(
      screen.queryByRole("dialog", { name: "Twitter (x) was added successfully" }),
    ).not.toBeInTheDocument();
  });

  it("shows the social that was added when they come back", async () => {
    bufferConnectionState.connected = true;
    const open = vi.fn(() => ({}) as Window);
    vi.spyOn(window, "open").mockImplementation(open);
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Add more channels" }));

    bufferChannelsState.channels = [
      defaultBufferChannel,
      {
        id: "channel-2",
        name: "pakstudios",
        service: "twitter",
        organizationName: "Pak",
      },
    ];
    vi.useFakeTimers();
    await changeDocumentVisibility("visible");

    expect(
      screen.getByRole("dialog", { name: "Twitter (x) was added successfully" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Twitter (x) · pakstudios" }),
    ).toHaveAttribute("aria-pressed", "true");

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(
      screen.queryByRole("dialog", { name: "Twitter (x) was added successfully" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
  });

  it("still sends Twitter when Instagram's reply fails", async () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [
      defaultBufferChannel,
      {
        id: "channel-2",
        name: "pakstudios",
        service: "twitter",
        organizationName: "Pak",
      },
    ];
    bufferQueueState.failChannelIds = ["channel-1"];
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Post now" }));
    });

    expect(bufferQueueCalls).toEqual(["channel-1", "channel-2"]);
    expect(
      screen.getByRole("dialog", { name: "Publish results" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Instagram could not be posted")).toBeInTheDocument();
    expect(screen.getByText("Twitter (x) posted successfully")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("tells the user to check Buffer when a channel cannot be confirmed", async () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [
      defaultBufferChannel,
      {
        id: "channel-2",
        name: "pakstudios",
        service: "twitter",
        organizationName: "Pak",
      },
    ];
    bufferQueueState.unknownChannelIds = ["channel-2"];
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Post now" }));
    });

    expect(
      screen.getByRole("dialog", { name: "Publish results" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Twitter \(x\): We couldn't confirm whether this post went through\. Check before trying again\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Instagram posted successfully")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("shows the saved post when the sheet opens without sending it again", async () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [
      defaultBufferChannel,
      {
        id: "channel-2",
        name: "pakstudios",
        service: "twitter",
        organizationName: "Pak",
      },
      {
        id: "channel-3",
        name: "Facebook",
        service: "facebook",
        organizationName: "Pak",
      },
    ];
    bufferLatestPublishState.publish = {
      id: "operation-1",
      imageKey: "photos",
      caption: "Studio look",
      mode: "now",
      scheduledAt: null,
      channels: [
        {
          id: "row-1",
          channelId: "channel-1",
          status: "succeeded",
          bufferPostId: "post-1",
          errorMessage: null,
        },
        {
          id: "row-2",
          channelId: "channel-2",
          status: "unknown",
          bufferPostId: null,
          errorMessage: null,
        },
        {
          id: "row-3",
          channelId: "channel-3",
          status: "failed",
          bufferPostId: null,
          errorMessage: "Buffer could not post that.",
        },
      ],
    };
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(screen.getByLabelText("Caption")).toHaveValue("Studio look");
    expect(screen.getByText("Instagram was posted.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Twitter (x): We couldn't confirm whether this post went through. Check before trying again.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Facebook could not be posted. Buffer could not post that.",
      ),
    ).toBeInTheDocument();
    expect(bufferQueueCalls).toEqual([]);
    expect(screen.queryByRole("button", { name: "Post again" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post now" })).toBeEnabled();
    expect(
      screen.queryByRole("dialog", { name: "Post successful" }),
    ).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Post now" }));
    });

    expect(bufferQueueCalls).toEqual(["channel-1", "channel-2", "channel-3"]);
    expect(bufferPostAgainCalls).toEqual([]);
  });

  it("uses the green Post again button after a settled prior publish", async () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [
      defaultBufferChannel,
      {
        id: "channel-2",
        name: "pakstudios",
        service: "twitter",
        organizationName: "Pak",
      },
    ];
    bufferLatestPublishState.publish = {
      id: "operation-1",
      imageKey: "photos",
      caption: "Studio look",
      mode: "now",
      scheduledAt: null,
      channels: [
        {
          id: "row-1",
          channelId: "channel-1",
          status: "succeeded",
          bufferPostId: "post-1",
          errorMessage: null,
        },
        {
          id: "row-2",
          channelId: "channel-2",
          status: "failed",
          bufferPostId: null,
          errorMessage: "Buffer could not post that.",
        },
      ],
    };
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(screen.queryByRole("button", { name: "Post now" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post again" })).toBeEnabled();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Post again" }));
    });

    expect(bufferQueueCalls).toEqual(["channel-1", "channel-2"]);
    expect(bufferPostAgainCalls).toEqual([]);
    expect(
      screen.getByRole("dialog", {
        name: "2 posts successful",
      }),
    ).toBeInTheDocument();
  });

  it("shows a spinner beside Schedule and Post now while sending", async () => {
    bufferConnectionState.connected = true;
    bufferQueueState.hold = true;
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Post now" }));
    });

    const queueButton = screen.getByRole("button", { name: "Post now" });
    expect(queueButton.querySelector(".animate-spin")).toBeInTheDocument();
    expect(queueButton).toHaveTextContent("Post now");

    await act(async () => {
      releaseBufferQueue();
    });

    expect(
      screen.getByRole("dialog", { name: "Post successful" }),
    ).toBeInTheDocument();

    cleanup();
    bufferQueueState.hold = true;
    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("tab", { name: "Schedule post" }));
    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value: "2027-11-02T15:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    });

    const scheduleButton = screen.getByRole("button", { name: "Schedule" });
    expect(scheduleButton.querySelector(".animate-spin")).toBeInTheDocument();
    expect(scheduleButton).toHaveTextContent("Schedule");
  });

  it("replaces the post form with a date and time picker when scheduling", async () => {
    bufferConnectionState.connected = true;
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("tab", { name: "Schedule post" }));

    expect(screen.getByRole("img", { name: "Generated image to post" })).toBeInTheDocument();
    expect(screen.getByLabelText("Date and time")).toHaveAttribute(
      "type",
      "datetime-local",
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Caption")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value: "2027-11-02T15:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByLabelText("Caption")).toBeInTheDocument();
    expect(screen.getByText(/Posts on /)).toBeInTheDocument();
    vi.useFakeTimers();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    });

    expect(
      screen.getByRole("dialog", { name: "Scheduled successfully" }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(
      screen.queryByRole("dialog", { name: "Scheduled successfully" }),
    ).not.toBeInTheDocument();
  });

  it("knows there is no Buffer connection before the click", () => {
    render(<ImageReferenceStudioToolbar />);

    expect(screen.getByRole("button", { name: "Post to socials" })).toHaveAttribute(
      "data-buffer-status",
      "not_connected",
    );
  });

  it("knows Buffer is connected when no social account is returned", () => {
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];

    render(<ImageReferenceStudioToolbar />);

    expect(screen.getByRole("button", { name: "Post to socials" })).toHaveAttribute(
      "data-buffer-status",
      "connected_no_channels",
    );
  });

  it("knows posting is ready only when a social account is returned", () => {
    bufferConnectionState.connected = true;

    render(<ImageReferenceStudioToolbar />);

    expect(screen.getByRole("button", { name: "Post to socials" })).toHaveAttribute(
      "data-buffer-status",
      "ready",
    );
  });

  it("knows when the Buffer check failed", () => {
    bufferConnectionState.isError = true;

    render(<ImageReferenceStudioToolbar />);

    expect(screen.getByRole("button", { name: "Post to socials" })).toHaveAttribute(
      "data-buffer-status",
      "connection_error",
    );
  });

  it("learns the connection is saved while the Buffer tab is open", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    setCompletedImageReferenceLook();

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
    expect(
      screen.queryByRole("dialog", { name: "Checking your connection..." }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("opens the post form only after they return and an account is confirmed", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));
    bufferConnectionState.connected = true;

    await changeDocumentVisibility("hidden");

    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();

    await changeDocumentVisibility("visible");

    expect(bufferChannelsRefetch).toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
  });

  it("shows the unfinished account step when they return before an account exists", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await changeDocumentVisibility("visible");

    expect(
      screen.getByRole("dialog", { name: "Return to pakpush" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Once you've connected your social accounts in Buffer, come back here to start publishing.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("asks again when Check connection finds an account and a look", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    bufferConnectionState.connected = true;
    bufferChannelsState.channels = [];
    setCompletedImageReferenceLook();

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await changeDocumentVisibility("visible");

    bufferChannelsState.channels = [defaultBufferChannel];
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Done" }),
      );
    });

    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
  });

  it("does not open the post dialog when they return with an account and no look", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));
    bufferConnectionState.connected = true;

    await changeDocumentVisibility("visible");

    expect(
      screen.queryByText("Generate a look, then post it."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("shows the connect step again when they return without a connection", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));

    await changeDocumentVisibility("visible");

    expect(
      screen.getByRole("dialog", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("shows the check failure when coming back cannot be verified", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));
    bufferConnectionState.isError = true;
    bufferConnectionRefetch.mockImplementation(async () => {
      notifyBufferMocks();
      return { isError: true, data: undefined };
    });

    await changeDocumentVisibility("visible");

    expect(
      screen.getByRole("dialog", {
        name: BUFFER_CHECK_MESSAGE,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("does not check Buffer when the new tab was blocked", async () => {
    vi.spyOn(window, "open").mockReturnValue(null);

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));

    await changeDocumentVisibility("visible");

    expect(bufferConnectionRefetch).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("dialog", { name: "Checking your connection..." }),
    ).not.toBeInTheDocument();
  });

  it("ignores an older connection check after a newer one has started", async () => {
    vi.spyOn(window, "open").mockImplementation(() => ({}) as Window);
    setCompletedImageReferenceLook();

    let releaseSlowCheck: (value: {
      isError: boolean;
      data: { connected: boolean };
    }) => void = () => {};
    let connectionChecks = 0;
    bufferConnectionRefetch.mockImplementation(() => {
      connectionChecks += 1;

      if (connectionChecks === 1) {
        return new Promise((resolve) => {
          releaseSlowCheck = resolve;
        });
      }

      notifyBufferMocks();
      return Promise.resolve({
        isError: false,
        data: { connected: true },
      });
    });

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));
    fireEvent.click(screen.getByRole("button", { name: "Connect to Buffer" }));

    await changeDocumentVisibility("visible");
    bufferConnectionState.connected = true;
    await changeDocumentVisibility("visible");

    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();

    await act(async () => {
      releaseSlowCheck({ isError: false, data: { connected: false } });
    });

    expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Connect your social accounts" }),
    ).not.toBeInTheDocument();
  });

  it("does not send a picture that only lives on this computer", () => {
    bufferConnectionState.connected = true;
    setCompletedImageReferenceLook("/dummy/front.jpeg");

    render(<ImageReferenceStudioToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Post to socials" }));

    expect(screen.getByText(/public image link/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post now" })).toBeDisabled();
  });
});
