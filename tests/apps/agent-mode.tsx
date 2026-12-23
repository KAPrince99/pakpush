import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ShellToolTabs } from "@/components/layout/shell-tool-tabs";
import { writePersistedAgentChatId } from "@/features/apps/agent-chat-persist";
import { writePersistedAgentMode } from "@/features/apps/agent-mode-persist";
import { AgentChatStoreHydrator } from "@/features/apps/components/agent-chat-store-hydrator";
import { AgentModeProvider } from "@/features/apps/components/agent-mode-provider";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { AgentModeSwitch } from "@/features/apps/components/agent-mode-switch";
import { AppsPage } from "@/features/apps/components/apps-page";

const generationState = vi.hoisted(() => ({
  data: null as {
    status: "pending" | "processing" | "completed" | "failed";
    error: string | null;
  } | null,
}));

vi.mock("@/hooks/on-model-generations/use-on-model-generation", () => ({
  useOnModelGeneration: (generationId: string | null) => ({
    data: generationId ? generationState.data : null,
  }),
}));

vi.mock("@/features/buffer/components/buffer-post-sheet", () => ({
  BufferPostSheet: ({
    initialDraft,
    imageUrls,
    onClose,
  }: {
    initialDraft?: { channels: Record<string, { caption: string }> } | null;
    imageUrls?: string[];
    onClose: () => void;
  }) => {
    const caption = initialDraft
      ? Object.values(initialDraft.channels)[0]?.caption
      : "";

    return (
      <div role="dialog" aria-label="Post to Buffer">
        {(imageUrls ?? []).map((url) => (
          <p key={url}>{url}</p>
        ))}
        <p>{caption}</p>
        <button type="button" onClick={onClose}>
          Close sheet
        </button>
      </div>
    );
  },
}));

const SAVED_CHAT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function jsonResponse(data: unknown) {
  return {
    ok: true,
    json: async () => ({ data }),
  };
}

function ndjsonResponse(events: unknown[]) {
  const encoder = new TextEncoder();
  const payload = events.map((event) => `${JSON.stringify(event)}\n`).join("");
  return {
    ok: true,
    headers: {
      get: (name: string) =>
        name.toLowerCase() === "content-type" ? "application/x-ndjson" : null,
    },
    body: {
      getReader() {
        let sent = false;
        return {
          async read() {
            if (sent) {
              return { done: true, value: undefined };
            }
            sent = true;
            return { done: false, value: encoder.encode(payload) };
          },
        };
      },
    },
    json: async () => {
      throw new Error("ndjson");
    },
  };
}

const DRAFT_ID = "11111111-1111-4111-8111-111111111111";
const LIVE_LOOK = "https://cdn.example.com/live-look.jpg";

function sampleDraft() {
  return {
    id: DRAFT_ID,
    userId: "22222222-2222-4222-8222-222222222222",
    status: "draft",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    selectedChannelIds: ["ch-ig"],
    editSeparately: false,
    channels: {
      "ch-ig": {
        imageUrls: [LIVE_LOOK],
        caption: "Linen look",
        format: "post",
        music: false,
        firstComment: "",
        collaborators: "",
        mode: "now",
        scheduledAt: "",
      },
    },
    productId: null,
  };
}

function defaultPost() {
  return {
    conversationId: SAVED_CHAT_ID,
    title: "Dress Amani in the linen shirt",
    reply: "I can dress Amani in that shirt.",
    draftId: null,
    draft: null,
  };
}

function defaultDetail(
  activityText: string | null = null,
  job?: {
    jobId: string;
    jobStatus: "pending" | "processing" | "completed" | "failed";
    jobError?: string | null;
  },
  draft?: ReturnType<typeof sampleDraft> | null,
) {
  return {
    id: SAVED_CHAT_ID,
    title: "Dress Amani in the linen shirt",
    jobId: job?.jobId ?? null,
    jobStatus: job?.jobStatus ?? null,
    jobError: job?.jobError ?? null,
    draftId: draft?.id ?? null,
    activityText,
    messages: [
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        role: "user",
        content: "Dress Amani in the linen shirt",
        createdAt: "2026-12-23T12:00:00.000Z",
      },
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        role: "assistant",
        content: "I can dress Amani in that shirt.",
        createdAt: "2026-12-23T12:00:01.000Z",
      },
    ],
    draft: draft ?? null,
  };
}

function mockAgentFetch(options?: {
  conversations?: { id: string; title: string; updatedAt: string }[];
  detail?: unknown;
  post?: unknown;
  statuses?: string[];
  continueDetail?: unknown;
  continuePost?: unknown;
  continueStatuses?: string[];
  hangContinue?: boolean;
}) {
  const conversations = options?.conversations ?? [];
  const post = options?.post ?? defaultPost();
  let detail = options?.detail ?? defaultDetail();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/v1/agent/conversations") {
        return jsonResponse(conversations);
      }
      if (
        url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue` &&
        init?.method === "POST"
      ) {
        if (options?.hangContinue !== false && !options?.continuePost) {
          return new Promise(() => undefined);
        }
        if (options?.continueDetail) {
          detail = options.continueDetail;
        }
        const continuePost = options?.continuePost ?? {
          ...defaultPost(),
          reply: "Draft is ready for your approval.",
          draftId: DRAFT_ID,
          draft: sampleDraft(),
        };
        const data = continuePost as {
          conversationId: string;
          title: string;
        };
        return ndjsonResponse([
          {
            type: "meta",
            conversationId: data.conversationId,
            title: data.title,
          },
          ...(
            options?.continueStatuses ?? [
              "On-model image created",
              "Writing caption",
              "Caption written",
              "Preparing the draft",
              "Completed",
            ]
          ).map((text) => ({ type: "status", text })),
          { type: "done", data: continuePost },
        ]);
      }
      if (url.startsWith("/api/v1/agent/conversations/")) {
        return jsonResponse(detail);
      }
      if (url === "/api/v1/agent" && init?.method === "POST") {
        const data = post as {
          conversationId: string;
          title: string;
        };
        return ndjsonResponse([
          {
            type: "meta",
            conversationId: data.conversationId,
            title: data.title,
          },
          ...(options?.statuses ?? ["Looking for images in the catalog"]).map(
            (text) => ({ type: "status", text }),
          ),
          { type: "done", data: post },
        ]);
      }
      return { ok: false, json: async () => ({ error: { message: "missing" } }) };
    }),
  );
}

function renderApps(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AgentModeProvider initial={false}>
        <AgentChatStoreHydrator initialConversationId={null}>
          {ui}
        </AgentChatStoreHydrator>
      </AgentModeProvider>
    </QueryClientProvider>,
  );
}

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
    writePersistedAgentChatId(null);
    generationState.data = null;
    useAgentChatStore.setState({ conversationId: null, hydrated: false });
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    mockAgentFetch();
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

  it("keeps chat open on Home after leaving and coming back without the query", async () => {
    writePersistedAgentMode(true);
    navigation.searchParams = new URLSearchParams();
    renderApps(<AppsPage />);

    expect(await screen.findByRole("heading", { name: "Agent" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).not.toBeInTheDocument();
  });

  it("replaces tools cards with the chat shell", async () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByRole("heading", { name: "Agent" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
  });

  it("replaces Explore Tools with New chat in agent mode", async () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    expect(await screen.findByRole("button", { name: "New chat" })).toBeInTheDocument();
    expect(screen.queryByText("Explore Tools")).not.toBeInTheDocument();
  });

  it("sends a chat message to the agent route", async () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    fireEvent.change(await screen.findByLabelText("Message"), {
      target: { value: "Dress Amani in the linen shirt" },
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send" })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(
      (await screen.findAllByText("Dress Amani in the linen shirt")).length,
    ).toBeGreaterThan(0);
    await waitFor(() => {
      expect(
        screen.getByText("I can dress Amani in that shirt."),
      ).toBeInTheDocument();
    });
    expect(fetch).toHaveBeenCalledWith(
      "/api/v1/agent",
      expect.objectContaining({ method: "POST" }),
    );
    expect(
      await screen.findByRole("button", { name: "Dress Amani in the linen shirt" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Looking for images in the catalog"),
    ).toBeInTheDocument();
  });

  it("shows live status under the chat while tools run", async () => {
    const encoder = new TextEncoder();
    let activityText = "Looking for images in the catalog";
    let finish: (() => void) | undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "/api/v1/agent/conversations") {
          return jsonResponse([]);
        }
        if (
          url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue` &&
          init?.method === "POST"
        ) {
          return new Promise(() => undefined);
        }
        if (url.startsWith("/api/v1/agent/conversations/")) {
          return jsonResponse(defaultDetail(activityText));
        }
        if (url === "/api/v1/agent" && init?.method === "POST") {
          return {
            ok: true,
            headers: {
              get: (name: string) =>
                name.toLowerCase() === "content-type"
                  ? "application/x-ndjson"
                  : null,
            },
            body: {
              getReader() {
                let step = 0;
                return {
                  async read() {
                    if (step === 0) {
                      step = 1;
                      return {
                        done: false,
                        value: encoder.encode(
                          `${JSON.stringify({
                            type: "meta",
                            conversationId: SAVED_CHAT_ID,
                            title: "Dress Amani in the linen shirt",
                          })}\n${JSON.stringify({
                            type: "status",
                            text: "Looking for images in the catalog",
                          })}\n`,
                        ),
                      };
                    }
                    if (step === 1) {
                      await finished;
                      activityText = "Found the catalog images";
                      step = 2;
                      return {
                        done: false,
                        value: encoder.encode(
                          `${JSON.stringify({
                            type: "status",
                            text: "Found the catalog images",
                          })}\n${JSON.stringify({
                            type: "done",
                            data: defaultPost(),
                          })}\n`,
                        ),
                      };
                    }
                    return { done: true, value: undefined };
                  },
                };
              },
            },
            json: async () => {
              throw new Error("ndjson");
            },
          };
        }
        return {
          ok: false,
          json: async () => ({ error: { message: "missing" } }),
        };
      }),
    );

    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    fireEvent.change(await screen.findByLabelText("Message"), {
      target: { value: "Dress Amani in the linen shirt" },
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send" })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByText("Looking for images in the catalog"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Agent is replying" }),
    ).toBeInTheDocument();

    finish?.();

    expect(
      await screen.findByText("Found the catalog images"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("I can dress Amani in that shirt."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("status", { name: "Agent is replying" }),
      ).not.toBeInTheDocument();
    });
  });

  it("restores the saved status line when a chat is reopened", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail("Found the catalog images"),
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    expect(
      await screen.findByText("Found the catalog images"),
    ).toBeInTheDocument();
  });

  it("opens a saved chat from the sidebar", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
    });
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Dress Amani in the linen shirt" }),
    );

    expect(
      await screen.findByText("I can dress Amani in that shirt."),
    ).toBeInTheDocument();
  });

  it("starts a fresh chat from New chat", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    expect(
      await screen.findByText("I can dress Amani in that shirt."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "New chat" }));

    expect(await screen.findByRole("heading", { name: "Agent" })).toBeInTheDocument();
    expect(
      screen.queryByText("I can dress Amani in that shirt."),
    ).not.toBeInTheDocument();
  });

  it("keeps Creating the on-model image while the job is running", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = { status: "processing", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail("Creating the on-model image", {
        jobId,
        jobStatus: "processing",
      }),
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("Creating the on-model image"),
    ).toBeInTheDocument();
  });

  it("shows On-model image created when the job finishes", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail("On-model image created", {
        jobId,
        jobStatus: "completed",
      }),
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("On-model image created"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("writes a caption and opens the Buffer sheet after the image is created", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const draft = sampleDraft();
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail("On-model image created", {
        jobId,
        jobStatus: "completed",
      }),
      continuePost: {
        conversationId: SAVED_CHAT_ID,
        title: "Dress Amani in the linen shirt",
        reply: "Draft is ready for your approval.",
        draftId: draft.id,
        draft,
      },
      continueDetail: {
        ...defaultDetail(
          "Completed",
          {
            jobId,
            jobStatus: "completed",
          },
          draft,
        ),
        messages: [
          ...defaultDetail().messages,
          {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            role: "assistant",
            content: "Draft is ready for your approval.",
            createdAt: "2026-12-23T12:00:02.000Z",
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("Draft is ready for your approval."),
    ).toBeInTheDocument();
    expect(await screen.findByText("Completed")).toBeInTheDocument();
    expect(
      await screen.findByRole("dialog", { name: "Post to Buffer" }),
    ).toBeInTheDocument();
    expect(screen.getByText(LIVE_LOOK)).toBeInTheDocument();
    expect(screen.getByText("Linen look")).toBeInTheDocument();
    expect(
      screen.queryByText(
        "The on-model image is ready. The job ID is",
        { exact: false },
      ),
    ).not.toBeInTheDocument();
  });

  it("opens a Failed popup with the job reason", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = {
      status: "failed",
      error: "The model photo could not be used.",
    };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail(null, {
        jobId,
        jobStatus: "failed",
        jobError: "The model photo could not be used.",
      }),
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByRole("dialog", { name: "On-model image failed" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The model photo could not be used."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("does not continue a job that is still creating", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = { status: "processing", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail("Creating the on-model image", {
        jobId,
        jobStatus: "processing",
      }),
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("Creating the on-model image"),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("opens the Buffer sheet when the agent saves a draft", async () => {
    mockAgentFetch({
      post: {
        conversationId: SAVED_CHAT_ID,
        title: "Prepare the post",
        reply: "Draft is ready for your approval.",
        draftId: DRAFT_ID,
        draft: sampleDraft(),
      },
    });
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    fireEvent.change(await screen.findByLabelText("Message"), {
      target: { value: "Prepare the post" },
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send" })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Post to Buffer" })).toBeInTheDocument();
    });
    expect(screen.getByText("Linen look")).toBeInTheDocument();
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
    renderApps(<AppsPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Agent" })).not.toBeInTheDocument();
  });
});
