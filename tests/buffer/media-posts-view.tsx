import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUFFER_CONNECT_ACTION, BUFFER_CONNECT_PATH } from "@/features/buffer/constants";
import { MediaPostsView } from "@/features/media-posts/components/media-posts-view";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import { useDeleteMediaPosts } from "@/hooks/buffer/use-media-posts-delete";
import { useSucceededBufferPublishes } from "@/hooks/buffer/use-succeeded-buffer-publishes";
import type { SucceededBufferPublish } from "@/types/buffer-publish-history";
import {
  bufferChannelsRefetch,
  bufferChannelsState,
  bufferConnectionRefetch,
  bufferConnectionState,
  defaultBufferChannel,
  notifyBufferMocks,
} from "@/tests/imageReference/helpers/bufferHook";

vi.mock("@/hooks/buffer/use-succeeded-buffer-publishes", () => ({
  useSucceededBufferPublishes: vi.fn(),
}));

vi.mock("@/hooks/buffer/use-media-posts-delete", () => ({
  useDeleteMediaPosts: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const useSucceededBufferPublishesMock = vi.mocked(useSucceededBufferPublishes);
const useDeleteMediaPostsMock = vi.mocked(useDeleteMediaPosts);

const deleteMutate = vi.fn();

function makePost(
  overrides: Partial<SucceededBufferPublish> = {},
): SucceededBufferPublish {
  return {
    attemptId: "attempt-1",
    operationId: "op-1",
    channelId: defaultBufferChannel.id,
    imageUrl: "https://cdn.example.com/a.jpg",
    imageUrls: ["https://cdn.example.com/a.jpg"],
    caption: "Look one",
    format: "post",
    mode: "now",
    scheduledAt: null,
    createdAt: "2026-06-01T12:00:00.000Z",
    bufferPostId: "post_1",
    ...overrides,
  };
}

function mockPostsQuery(options: {
  items?: SucceededBufferPublish[];
  totalCount?: number;
  isPending?: boolean;
  isError?: boolean;
  isSuccess?: boolean;
}) {
  const isPending = options.isPending ?? false;
  const isError = options.isError ?? false;
  const isSuccess =
    options.isSuccess ?? (!isPending && !isError);

  useSucceededBufferPublishesMock.mockReturnValue({
    data: isPending
      ? undefined
      : {
          items: options.items ?? [],
          totalCount: options.totalCount ?? (options.items?.length ?? 0),
          nextOffset: null,
        },
    isPending,
    isLoading: isPending,
    isError,
    isSuccess,
    isFetching: isPending,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSucceededBufferPublishes>);
}

function renderView() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MediaPostsView />
    </QueryClientProvider>,
  );
}

describe("Media Posts view", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    bufferConnectionState.connected = true;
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

    deleteMutate.mockReset();
    useDeleteMediaPostsMock.mockReturnValue({
      mutate: deleteMutate,
      reset: vi.fn(),
      isPending: false,
      isError: false,
      isSuccess: false,
      data: undefined,
      error: null,
    } as unknown as ReturnType<typeof useDeleteMediaPosts>);

    mockPostsQuery({ items: [] });
  });

  it("shows a posts skeleton while Buffer connection is still loading", () => {
    bufferConnectionState.isPending = true;
    bufferConnectionState.connected = false;

    const { container } = renderView();

    expect(screen.getByLabelText("Loading posts")).toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: BUFFER_CONNECT_ACTION }),
    ).not.toBeInTheDocument();
  });

  it("shows Connect Buffer empty state when not connected", () => {
    bufferConnectionState.connected = false;
    bufferChannelsState.channels = [];

    const open = vi.spyOn(window, "open").mockReturnValue({} as Window);

    renderView();

    expect(
      screen.getByRole("heading", { name: "Connect your social accounts" }),
    ).toBeInTheDocument();

    const emptyState = screen
      .getByRole("heading", { name: "Connect your social accounts" })
      .closest("div")!;
    fireEvent.click(
      within(emptyState).getByRole("button", { name: BUFFER_CONNECT_ACTION }),
    );

    expect(open).toHaveBeenCalledWith(BUFFER_CONNECT_PATH, "_blank");
    open.mockRestore();
  });

  it("shows Add Social channels empty state when connected with no channels", () => {
    bufferChannelsState.channels = [];

    const open = vi.spyOn(window, "open").mockReturnValue({} as Window);

    renderView();

    expect(
      screen.getByRole("heading", { name: "Add a social account" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Add Social channels" }),
    );

    expect(open).toHaveBeenCalledWith(BUFFER_CHANNELS_URL, "_blank");
    open.mockRestore();
  });

  it("shows no-posts empty state for a connected channel with no sends", () => {
    mockPostsQuery({ items: [], totalCount: 0 });

    renderView();

    expect(
      screen.getByRole("heading", { name: "No posts yet" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create in Studio" }),
    ).toBeInTheDocument();
  });

  it("shows a skeleton while posts for the active channel are loading", () => {
    mockPostsQuery({ isPending: true });

    renderView();

    expect(screen.getByLabelText("Loading posts")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "No posts yet" }),
    ).not.toBeInTheDocument();
  });

  it("renders the grid and opens delete confirm from a card", () => {
    const posts = [
      makePost({ attemptId: "attempt-1", caption: "First look" }),
      makePost({
        attemptId: "attempt-2",
        caption: "Second look",
        imageUrl: "https://cdn.example.com/b.jpg",
        imageUrls: ["https://cdn.example.com/b.jpg"],
      }),
    ];
    mockPostsQuery({ items: posts, totalCount: 2 });

    renderView();

    expect(
      screen.getByRole("button", { name: "View post: First look" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "View post: Second look" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Delete post" })[0]!);

    const dialog = screen.getByRole("dialog", {
      name: "Remove from Media Posts?",
    });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/only clears it here/i)).toBeInTheDocument();
  });

  it("selects posts, shows the toolbar, and confirms bulk delete", () => {
    const posts = [
      makePost({ attemptId: "attempt-1", caption: "First look" }),
      makePost({
        attemptId: "attempt-2",
        caption: "Second look",
        imageUrl: "https://cdn.example.com/b.jpg",
        imageUrls: ["https://cdn.example.com/b.jpg"],
      }),
    ];
    mockPostsQuery({ items: posts, totalCount: 2 });

    renderView();

    fireEvent.click(screen.getAllByRole("button", { name: "Select post" })[0]!);

    expect(screen.getByText("1 selected")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select all" }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    const dialog = screen.getByRole("dialog", { name: "Delete 2 posts?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(deleteMutate).toHaveBeenCalledTimes(1);
    const [payload] = deleteMutate.mock.calls[0]!;
    expect(payload).toHaveLength(2);
    expect(payload.map((post: SucceededBufferPublish) => post.attemptId)).toEqual(
      ["attempt-1", "attempt-2"],
    );
  });

  it("uses cancel-scheduled copy when deleting a future Buffer schedule", () => {
    mockPostsQuery({
      items: [
        makePost({
          mode: "schedule",
          scheduledAt: "2099-06-02T12:00:00.000Z",
          bufferPostId: "post_sched",
          caption: "Later",
        }),
      ],
      totalCount: 1,
    });

    renderView();

    fireEvent.click(screen.getByRole("button", { name: "Delete post" }));

    expect(
      screen.getByRole("dialog", { name: "Cancel scheduled post?" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel post" })).toBeInTheDocument();
  });

  it("shows retry UI when channels fail to load", () => {
    bufferChannelsState.isError = true;
    bufferChannelsState.channels = [];

    renderView();

    const heading = screen.getByRole("heading", {
      name: "Couldn't load accounts",
    });
    expect(heading).toBeInTheDocument();
    fireEvent.click(
      within(heading.closest("div")!).getByRole("button", { name: "Retry" }),
    );
    expect(bufferConnectionRefetch).toHaveBeenCalled();
    expect(bufferChannelsRefetch).toHaveBeenCalled();
  });

  it("shows retry UI when posts fail to load", () => {
    mockPostsQuery({ isError: true, isSuccess: false });

    renderView();

    expect(
      screen.getByRole("heading", { name: "Couldn't load posts" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
