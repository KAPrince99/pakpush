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
import { AppsPage } from "@/features/apps/components/apps-page";
import { PushDock } from "@/features/apps/components/push-dock";

const generationState = vi.hoisted(() => ({
  data: null as {
    status: "pending" | "processing" | "completed" | "failed";
    error: string | null;
  } | null,
  isSuccess: false,
}));

vi.mock("@/hooks/on-model-generations/use-on-model-generation", () => ({
  useOnModelGeneration: (generationId: string | null) => ({
    data: generationId ? generationState.data : null,
    isSuccess: Boolean(generationId) && generationState.isSuccess,
  }),
}));

vi.mock("@/features/buffer/components/buffer-post-sheet", () => ({
  BufferPostSheet: ({
    initialDraft,
    initialCaption,
    imageUrls,
    onClose,
  }: {
    initialDraft?: {
      id?: string;
      channels: Record<string, { caption: string }>;
    } | null;
    initialCaption?: string;
    imageUrls?: string[];
    onClose: () => void;
  }) => {
    const caption = initialDraft
      ? Object.values(initialDraft.channels)[0]?.caption
      : (initialCaption ?? "");

    return (
      <div role="dialog" aria-label="Post to Buffer">
        {(imageUrls ?? []).map((url) => (
          <p key={url}>{url}</p>
        ))}
        <p>{caption}</p>
        {initialDraft?.id ? <p>Saved draft {initialDraft.id}</p> : null}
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
        parts: [],
      },
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        role: "assistant",
        content: "I can dress Amani in that shirt.",
        createdAt: "2026-12-23T12:00:01.000Z",
        parts: [],
      },
    ],
    draft: draft ?? null,
  };
}

function mockAgentFetch(options?: {
  conversations?: { id: string; title: string; updatedAt: string }[];
  detail?: unknown;
  post?: unknown;
  postDetail?: unknown;
  postTools?: unknown[];
  statuses?: string[];
  continueDetail?: unknown;
  continuePost?: unknown;
  continueStatuses?: string[];
  hangContinue?: boolean;
  captionSheetDraft?: unknown;
}) {
  let conversations = [...(options?.conversations ?? [])];
  const post = options?.post ?? defaultPost();
  let detail = options?.detail ?? defaultDetail();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/v1/agent/conversations") {
        return jsonResponse(conversations);
      }
      const deleteMatch = url.match(
        /^\/api\/v1\/agent\/conversations\/([^/]+)$/,
      );
      if (deleteMatch && init?.method === "DELETE") {
        const deletedId = deleteMatch[1];
        conversations = conversations.filter(
          (conversation) => conversation.id !== deletedId,
        );
        return jsonResponse({ id: deletedId });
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
          reply: "Caption written",
          draftId: null,
          draft: null,
        };
        const data = continuePost as {
          conversationId: string;
          title: string;
        };
        conversations = [
          {
            id: data.conversationId,
            title: data.title,
            updatedAt: "2026-12-23T12:00:02.000Z",
          },
          ...conversations.filter(
            (conversation) => conversation.id !== data.conversationId,
          ),
        ];
        return ndjsonResponse([
          {
            type: "meta",
            conversationId: data.conversationId,
            title: data.title,
          },
          {
            type: "tool",
            id: "checking-image-status",
            name: "get_generation_status",
            status: "ok",
          },
          {
            type: "tool",
            id: "dummy-generate-caption",
            name: "generate_caption",
            status: "running",
          },
          {
            type: "tool",
            id: "dummy-generate-caption",
            name: "generate_caption",
            status: "ok",
          },
          ...(
            options?.continueStatuses ?? [
              "On-model image created",
              "Writing caption",
              "Caption written",
            ]
          ).map((text) => ({ type: "status", text })),
          { type: "done", data: continuePost },
        ]);
      }
      const captionSheetMatch = url.match(
        /^\/api\/v1\/agent\/conversations\/([^/]+)\/caption-sheet\?toolId=([^&]+)$/,
      );
      if (captionSheetMatch) {
        const toolId = decodeURIComponent(captionSheetMatch[2] ?? "");
        const messages =
          detail &&
          typeof detail === "object" &&
          "messages" in detail &&
          Array.isArray(detail.messages)
            ? detail.messages
            : [];
        const tool = messages
          .flatMap((message) =>
            message &&
            typeof message === "object" &&
            "parts" in message &&
            Array.isArray(message.parts)
              ? message.parts
              : [],
          )
          .find((part) => {
            if (!part || typeof part !== "object") {
              return false;
            }
            return (
              "type" in part &&
              part.type === "tool" &&
              "id" in part &&
              part.id === toolId &&
              "name" in part &&
              part.name === "generate_caption"
            );
          }) as { output?: unknown } | undefined;
        const output =
          tool?.output && typeof tool.output === "object"
            ? (tool.output as Record<string, unknown>)
            : null;
        return jsonResponse(
          output
            ? {
                jobId: output.jobId,
                caption: output.caption,
                imageUrl: output.imageUrl,
                draft: options?.captionSheetDraft ?? output.draft ?? null,
              }
            : null,
        );
      }
      if (url.startsWith("/api/v1/agent/conversations/")) {
        return jsonResponse(detail);
      }
      if (url === "/api/v1/agent" && init?.method === "POST") {
        const data = post as {
          conversationId: string;
          title: string;
          reply: string;
        };
        conversations = [
          {
            id: data.conversationId,
            title: data.title,
            updatedAt: "2026-12-23T12:00:01.000Z",
          },
          ...conversations.filter(
            (conversation) => conversation.id !== data.conversationId,
          ),
        ];
        detail = options?.postDetail ?? {
          ...(typeof detail === "object" && detail ? detail : defaultDetail()),
          id: data.conversationId,
          title: data.title,
          messages: [
            {
              id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
              role: "user",
              content: "Dress Amani in the linen shirt",
              createdAt: "2026-12-23T12:00:00.000Z",
              parts: [],
            },
            {
              id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
              role: "assistant",
              content: data.reply,
              createdAt: "2026-12-23T12:00:01.000Z",
              parts: [
                {
                  type: "tool",
                  id: "dummy-find-catalog",
                  name: "find_catalog_items",
                  status: "ok",
                  input: { name: "linen shirt" },
                  output: {
                    outcome: "found",
                    query: "linen shirt",
                    match: { id: "cat_linen_shirt", name: "Linen shirt" },
                    options: [],
                  },
                },
              ],
            },
          ],
        };
        const postTools = options?.postTools ?? [
          {
            type: "tool",
            id: "dummy-find-catalog",
            name: "find_catalog_items",
            status: "running",
            input: { name: "linen shirt" },
          },
          {
            type: "tool",
            id: "dummy-find-catalog",
            name: "find_catalog_items",
            status: "ok",
            input: { name: "linen shirt" },
            output: {
              outcome: "found",
              query: "linen shirt",
              match: { id: "cat_linen_shirt", name: "Linen shirt" },
              options: [],
            },
          },
        ];
        return ndjsonResponse([
          {
            type: "meta",
            conversationId: data.conversationId,
            title: data.title,
          },
          ...postTools,
          ...(options?.statuses ?? ["Looking for linen shirt"]).map(
            (text) => ({ type: "status", text }),
          ),
          { type: "done", data: post },
        ]);
      }
      return { ok: false, json: async () => ({ error: { message: "missing" } }) };
    }),
  );
}

function appsTree(ui: ReactNode, client: QueryClient) {
  return (
    <QueryClientProvider client={client}>
      <AgentModeProvider initial={false}>
        <AgentChatStoreHydrator initialConversationId={null}>
          <div className="relative">
            {ui}
            <PushDock />
          </div>
        </AgentChatStoreHydrator>
      </AgentModeProvider>
    </QueryClientProvider>
  );
}

function renderApps(ui: ReactNode) {
  if (navigation.searchParams.get("mode") === "agent") {
    writePersistedAgentMode(true);
  }

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(appsTree(ui, client));

  return {
    ...view,
    rerenderApps(nextUi: ReactNode) {
      view.rerender(appsTree(nextUi, client));
    },
  };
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
    generationState.isSuccess = false;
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

  it("shows tool tabs on Home without an Agent mode switch", () => {
    render(<ShellToolTabs />);

    expect(screen.getByRole("tablist", { name: "Tool types" })).toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: "Agent mode" }),
    ).not.toBeInTheDocument();
  });

  it("keeps tool tabs on Library without an Agent mode switch", () => {
    navigation.pathname = "/library";
    render(<ShellToolTabs />);

    expect(screen.getByRole("tablist", { name: "Tool types" })).toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: "Agent mode" }),
    ).not.toBeInTheDocument();
  });

  it("shows the Push launcher on the Home dashboard", () => {
    renderApps(<AppsPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Push" })).toBeInTheDocument();
  });

  it("turns Push on in the Home URL and keeps the tool filter", () => {
    navigation.searchParams = new URLSearchParams("tool=on-model");
    renderApps(<AppsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Open Push" }));

    expect(navigation.replace).toHaveBeenCalledWith(
      "/apps?tool=on-model&mode=agent",
      { scroll: false },
    );
    expect(document.cookie).toContain("pakpush-agent-mode=1");
  });

  it("keeps Push open on Home after leaving and coming back without the query", async () => {
    writePersistedAgentMode(true);
    navigation.searchParams = new URLSearchParams();
    renderApps(<AppsPage />);

    expect(await screen.findByRole("heading", { name: "Push" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
  });

  it("opens the compact Push box and keeps the tools cards", async () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByRole("heading", { name: "Push" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Dress this product on a model" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Open Push" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Close Push" }),
    ).toBeInTheDocument();
  });

  it("replaces Explore Tools with chats while Push is open", async () => {
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    expect(
      (await screen.findAllByRole("button", { name: "New chat" })).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Chats")).toBeInTheDocument();
    expect(screen.queryByText("Explore Tools")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chats" })).not.toBeInTheDocument();
  });

  it("shows Explore Tools in the sidebar while Push is closed", () => {
    renderApps(
      <>
        <AppSidebar />
        <AppsPage />
      </>,
    );

    expect(screen.getByText("Explore Tools")).toBeInTheDocument();
    expect(screen.queryByText("Chats")).not.toBeInTheDocument();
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
    await waitFor(() => {
      expect(
        vi.mocked(fetch).mock.calls.filter(([input, init]) => {
          const url = String(input);
          return (
            url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}` &&
            (init as RequestInit | undefined)?.method !== "DELETE"
          );
        }).length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(
      await screen.findByRole("button", { name: "Dress Amani in the linen shirt" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Linen shirt selected")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Linen shirt selected done"),
    ).toBeInTheDocument();
  });

  it("shows three bouncing dots while Push is still starting a reply", async () => {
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
        if (url === "/api/v1/agent" && init?.method === "POST") {
          await finished;
          return ndjsonResponse([
            {
              type: "done",
              data: defaultPost(),
            },
          ]);
        }
        if (url.startsWith("/api/v1/agent/conversations/")) {
          return jsonResponse({
            ...defaultDetail(),
            messages: [
              {
                id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
                role: "user",
                content: "Dress Amani in the linen shirt",
                createdAt: "2026-12-23T12:00:00.000Z",
                parts: [],
              },
            ],
          });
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

    const dots = await screen.findByRole("status", { name: "Agent is replying" });
    expect(dots.className).not.toMatch(/border/);
    expect(dots.querySelectorAll(".agent-reply-dot")).toHaveLength(3);

    finish?.();

    expect(
      await screen.findByText("I can dress Amani in that shirt."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("status", { name: "Agent is replying" }),
      ).not.toBeInTheDocument();
    });
  });

  it("shows task cards with the box loader, then a blue check", async () => {
    const encoder = new TextEncoder();
    let activityText = "Looking for linen shirt";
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
          const detail = defaultDetail(activityText);
          const toolDone = activityText === "Linen shirt selected";
          return jsonResponse({
            ...detail,
            messages: [
              detail.messages[0],
              {
                ...detail.messages[1],
                parts: [
                  {
                    type: "tool",
                    id: "dummy-find-catalog",
                    name: "find_catalog_items",
                    status: toolDone ? "ok" : "running",
                    input: { name: "linen shirt" },
                    ...(toolDone
                      ? {
                          output: {
                            outcome: "found",
                            query: "linen shirt",
                            match: {
                              id: "cat_linen_shirt",
                              name: "Linen shirt",
                            },
                            options: [],
                          },
                        }
                      : {}),
                  },
                ],
              },
            ],
          });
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
                            type: "tool",
                            id: "dummy-find-catalog",
                            name: "find_catalog_items",
                            status: "running",
                            input: { name: "linen shirt" },
                          })}\n`,
                        ),
                      };
                    }
                    if (step === 1) {
                      await finished;
                      activityText = "Linen shirt selected";
                      step = 2;
                      return {
                        done: false,
                        value: encoder.encode(
                          `${JSON.stringify({
                            type: "tool",
                            id: "dummy-find-catalog",
                            name: "find_catalog_items",
                            status: "ok",
                            input: { name: "linen shirt" },
                            output: {
                              outcome: "found",
                              query: "linen shirt",
                              match: {
                                id: "cat_linen_shirt",
                                name: "Linen shirt",
                              },
                              options: [],
                            },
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

    const runningLabel = await screen.findByText("Looking for linen shirt");
    expect(runningLabel).toHaveClass("studio-generation-status-text");
    expect(runningLabel).toHaveClass("text-base");
    expect(runningLabel).toHaveClass("font-normal");
    expect(runningLabel.closest("div")?.className ?? "").not.toMatch(/border/);
    expect(runningLabel.closest("button")?.className ?? "").toMatch(/w-fit/);
    expect(
      screen.getByRole("status", { name: "Looking for linen shirt" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Running")).not.toBeInTheDocument();

    finish?.();

    const finishedLabel = await screen.findByText("Linen shirt selected");
    expect(finishedLabel).not.toHaveClass("studio-generation-status-text");
    expect(finishedLabel).toHaveClass("text-base");
    expect(finishedLabel).toHaveClass("font-normal");
    expect(finishedLabel).toHaveClass("text-foreground");
    expect(
      await screen.findByLabelText("Linen shirt selected done"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("I can dress Amani in that shirt."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("status", { name: "Looking for linen shirt" }),
      ).not.toBeInTheDocument();
    });
  });

  it("restores finished task cards when a chat is reopened", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Found the catalog images"),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "I can dress Amani in that shirt.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "dummy-list-catalog",
                name: "list_catalog_items",
                status: "ok",
                output: {
                  items: [{ id: "cat_linen_shirt", name: "Linen shirt" }],
                },
              },
              {
                type: "tool",
                id: "dummy-list-models",
                name: "list_models_and_backgrounds",
                status: "ok",
                output: {
                  models: [{ id: "amani", name: "Amani" }],
                  backgrounds: [{ id: "ivory", label: "Ivory" }],
                },
              },
              {
                type: "tool",
                id: "dummy-start-on-model",
                name: "start_on_model_generation",
                status: "ok",
                input: {
                  modelId: "amani",
                  backgroundId: "ivory",
                  topItemId: "cat_linen_shirt",
                },
              },
            ],
          },
        ],
      },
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
      await screen.findByText("Linen shirt selected"),
    ).toBeInTheDocument();
    expect(screen.getByText("Amani selected")).toBeInTheDocument();
    expect(screen.getByText("Ivory selected")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Linen shirt selected done"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Amani selected done")).toBeInTheDocument();
    expect(screen.getByLabelText("Ivory selected done")).toBeInTheDocument();
  });

  it("does not treat the first live list item as selected before a look starts", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress a model",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Found the catalog images"),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "I found the catalog and models.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "live-list-catalog",
                name: "list_catalog_items",
                status: "ok",
                output: {
                  items: [
                    { id: "item-1", name: "Red shirt" },
                    { id: "item-2", name: "Blue trousers" },
                  ],
                },
              },
              {
                type: "tool",
                id: "live-list-models",
                name: "list_models_and_backgrounds",
                status: "ok",
                output: {
                  models: [
                    { id: "amani", name: "Amani" },
                    { id: "sade", name: "Sade" },
                  ],
                  backgrounds: [
                    { id: "white", label: "White" },
                    { id: "ivory", label: "Ivory" },
                  ],
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByText("Looked through catalog")).toBeInTheDocument();
    expect(
      screen.getByText("Looked through models and backgrounds"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Catalog ready")).not.toBeInTheDocument();
    expect(screen.queryByText("Model selected")).not.toBeInTheDocument();
    expect(screen.queryByText("Background selected")).not.toBeInTheDocument();
    expect(screen.queryByText("Amani selected")).not.toBeInTheDocument();
    expect(screen.queryByText("White selected")).not.toBeInTheDocument();
    expect(screen.queryByText("Red shirt, Blue trousers")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Looked through catalog done"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("I found the catalog and models.")).toBeInTheDocument();
  });

  it("keeps a longer catalog question in the chat", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress this product on a model",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Found the catalog images"),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress this product on a model",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content:
              "Which item should I dress the model in? Tops: Red Flower Shirt, Puffy green Jacket.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "live-list-catalog",
                name: "list_catalog_items",
                status: "ok",
                output: {
                  items: [
                    { id: "item-1", name: "Red Flower Shirt" },
                    { id: "item-2", name: "Puffy green Jacket" },
                  ],
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByText("Looked through catalog")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Which item should I dress the model in? Tops: Red Flower Shirt, Puffy green Jacket.",
      ),
    ).toBeInTheDocument();
  });

  it("shows Looking for Amani then Amani selected on a named look", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Amani selected"),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "find-linen",
                name: "find_catalog_items",
                status: "ok",
                input: { name: "linen shirt" },
                output: {
                  outcome: "found",
                  query: "linen shirt",
                  match: { id: "cat_linen_shirt", name: "Linen shirt" },
                  options: [],
                },
              },
              {
                type: "tool",
                id: "find-amani",
                name: "find_model",
                status: "ok",
                input: { name: "Amani" },
                output: {
                  outcome: "found",
                  query: "Amani",
                  match: { id: "amani", name: "Amani" },
                  options: [],
                },
              },
              {
                type: "tool",
                id: "start-look",
                name: "start_on_model_generation",
                status: "ok",
                input: {
                  modelId: "amani",
                  topItemId: "cat_linen_shirt",
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByText("Linen shirt selected")).toBeInTheDocument();
    expect(screen.getByText("Amani selected")).toBeInTheDocument();
    expect(screen.queryByText("Ivory selected")).not.toBeInTheDocument();
    expect(screen.queryByText("Background selected")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Amani selected done")).toBeInTheDocument();
  });

  it("asks for clothes after Dress Amani without a background row", async () => {
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Amani selected"),
        title: "Dress Amani",
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress Amani",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "What clothes do you want Amani to wear?",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "find-amani",
                name: "find_model",
                status: "ok",
                input: { name: "Amani" },
                output: {
                  outcome: "found",
                  query: "Amani",
                  match: { id: "amani", name: "Amani" },
                  options: [],
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByText("Amani selected")).toBeInTheDocument();
    expect(
      screen.getByText("What clothes do you want Amani to wear?"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Catalog ready")).not.toBeInTheDocument();
    expect(screen.queryByText("Background selected")).not.toBeInTheDocument();
    expect(screen.queryByText("Ivory selected")).not.toBeInTheDocument();
  });

  it("opens a saved chat from the Push box", async () => {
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
    expect(
      vi.mocked(fetch).mock.calls.filter(([input, init]) => {
        const url = String(input);
        return (
          url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}` &&
          (init as RequestInit | undefined)?.method !== "DELETE"
        );
      }).length,
    ).toBeGreaterThanOrEqual(1);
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

    fireEvent.click(screen.getAllByRole("button", { name: "New chat" })[0]!);

    expect(await screen.findByRole("heading", { name: "Push" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Dress this product on a model" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("I can dress Amani in that shirt."),
    ).not.toBeInTheDocument();
  });

  it("deletes a saved chat from the Push chat list", async () => {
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

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Delete Dress Amani in the linen shirt",
      }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Delete chat?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Dress Amani in the linen shirt will be removed. Drafts, posts, Library images, and catalog products stay.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", {
          name: "Dress Amani in the linen shirt",
        }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.queryByText("I can dress Amani in that shirt."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Dress this product on a model" }),
    ).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("keeps On-model image generation started while the job is running", async () => {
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
      detail: {
        ...defaultDetail("Creating the on-model image", {
          jobId,
          jobStatus: "processing",
        }),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content:
              "Your on-model image is being created. It's still processing, and the chat will keep checking on it.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "running",
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("On-model image generation started"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", {
        name: "On-model image generation started",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("The on-model image is being created."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("It's still processing", { exact: false }),
    ).not.toBeInTheDocument();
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
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "running",
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByLabelText("On-model image generated done"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("The on-model image is being created."),
    ).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(
      screen.queryByText("Draft is ready for your approval."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("refreshes a finished look chat once instead of refetching it in a loop", async () => {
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
      await screen.findByText("Dress Amani in the linen shirt"),
    ).toBeInTheDocument();

    const conversationGets = () =>
      vi.mocked(fetch).mock.calls.filter(([input, init]) => {
        const url = String(input);
        return (
          url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}` &&
          (init as RequestInit | undefined)?.method !== "DELETE"
        );
      }).length;

    await waitFor(() => {
      expect(conversationGets()).toBeGreaterThanOrEqual(1);
    });
    const afterRefresh = conversationGets();
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    expect(conversationGets()).toBe(afterRefresh);
    expect(conversationGets()).toBeLessThanOrEqual(3);
  });

  it("reopens a finished look chat instead of staying on creating", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const creatingDetail = {
      ...defaultDetail("Creating the on-model image", {
        jobId,
        jobStatus: "processing",
      }),
      messages: [
        ...defaultDetail().messages.slice(0, 1),
        {
          id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          role: "assistant",
          content: "The on-model image is being created.",
          createdAt: "2026-12-23T12:00:01.000Z",
          parts: [
            {
              type: "tool",
              id: "checking-image-status",
              name: "get_generation_status",
              status: "running",
              output: { jobId, status: "processing" },
            },
          ],
        },
      ],
    };
    const finishedDetail = {
      ...defaultDetail("On-model image created", {
        jobId,
        jobStatus: "completed",
      }),
      messages: [
        ...defaultDetail().messages.slice(0, 1),
        {
          id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          role: "assistant",
          content: "The on-model image is being created.",
          createdAt: "2026-12-23T12:00:01.000Z",
          parts: [
            {
              type: "tool",
              id: "checking-image-status",
              name: "get_generation_status",
              status: "ok",
              output: { jobId, status: "completed" },
            },
          ],
        },
      ],
    };

    generationState.data = { status: "processing", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: creatingDetail,
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("The on-model image is being created."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close Push" }));

    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:02.000Z",
        },
      ],
      detail: finishedDetail,
    });

    fireEvent.click(screen.getByRole("button", { name: "Open Push" }));

    expect(
      await screen.findByLabelText("On-model image generated done"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("The on-model image is being created."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("status", {
        name: "On-model image generation started",
      }),
    ).not.toBeInTheDocument();
  });

  it("checks the look from the checking row when the chat lost the look id", async () => {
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
      detail: {
        ...defaultDetail("Creating the on-model image"),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "running",
                output: { jobId, status: "processing" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByLabelText("On-model image generated done"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("The on-model image is being created."),
    ).not.toBeInTheDocument();
  });

  it("stops creating when the look is no longer there", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = null;
    generationState.isSuccess = true;
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Caption written", {
          jobId,
          jobStatus: "processing",
        }),
        jobStatus: null,
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "running",
                output: { jobId, status: "processing" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(await screen.findByText("On-model image failed")).toBeInTheDocument();
    expect(
      screen.queryByText("The on-model image is being created."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("status", {
        name: "On-model image generation started",
      }),
    ).not.toBeInTheDocument();
  });

  it("hides a historical wait paragraph after the image is generated", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the Red Flower Shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail(
          "Completed",
          {
            jobId,
            jobStatus: "completed",
          },
          sampleDraft(),
        ),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content:
              "Your on-model image is being created. It's still processing, and the chat will keep checking on it.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "ok",
              },
            ],
          },
          {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            role: "assistant",
            content:
              "Caption: Brighten your day with this charming maroon floral shirt! Channels: Instagram and Twitter. Timing: now.",
            createdAt: "2026-12-23T12:00:02.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption",
                name: "generate_caption",
                status: "ok",
              },
              {
                type: "tool",
                id: "prepare-draft",
                name: "prepare_post_draft",
                status: "ok",
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByLabelText("On-model image generated done"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("It's still processing", { exact: false }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Brighten your day with this charming maroon floral shirt!", {
        exact: false,
      }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByText("Draft is ready for your approval."),
    ).toBeInTheDocument();
    expect(screen.getByText("Caption written")).toBeInTheDocument();
    expect(screen.getByText("Draft ready")).toBeInTheDocument();
    expect(
      screen.queryByText("Channels: Instagram and Twitter", { exact: false }),
    ).not.toBeInTheDocument();
  });

  it("stops after a finished look and does not caption or open the Buffer sheet", async () => {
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
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "ok",
                output: { jobId, status: "completed" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByLabelText("On-model image generated done"),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(
      screen.getByText("You can look at it", { exact: false }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "here" })).toHaveAttribute(
      "href",
      `/library/on-model/${jobId}`,
    );
    expect(
      screen.queryByText("Draft is ready for your approval."),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Caption written")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "open push sheet to prepare content",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Dress Amani in the linen shirt")).toBeInTheDocument();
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
      await screen.findByText("On-model image generation started"),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );

    const conversationGets = () =>
      vi.mocked(fetch).mock.calls.filter(([input, init]) => {
        const url = String(input);
        return (
          url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}` &&
          (init as RequestInit | undefined)?.method !== "DELETE"
        );
      }).length;

    const afterLoad = conversationGets();
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    expect(conversationGets()).toBe(afterLoad);
  });

  it("refreshes the chat after a caption continue finishes", async () => {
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
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress Amani in the linen shirt and write a caption",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
        ],
      },
      continuePost: {
        conversationId: SAVED_CHAT_ID,
        title: "Dress Amani in the linen shirt",
        reply: "Caption written",
        draftId: null,
        draft: null,
      },
      continueDetail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress Amani in the linen shirt and write a caption",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-23T12:00:02.000Z",
            parts: [
              {
                type: "tool",
                id: "dummy-generate-caption",
                name: "generate_caption",
                status: "ok",
                output: { jobId, caption: "Linen look", imageUrl: LIVE_LOOK },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect((await screen.findAllByText("Caption written")).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByRole("button", { name: "open push sheet to prepare content" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );

    const conversationGets = () =>
      vi.mocked(fetch).mock.calls.filter(([input, init]) => {
        const url = String(input);
        return (
          url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}` &&
          (init as RequestInit | undefined)?.method !== "DELETE"
        );
      }).length;

    await waitFor(() => {
      expect(conversationGets()).toBeGreaterThanOrEqual(2);
    });
  });

  it("does not reopen the Buffer sheet when visiting a chat that already finished a draft", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Amani in the linen shirt",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: defaultDetail(
        "Completed",
        {
          jobId,
          jobStatus: "completed",
        },
        sampleDraft(),
      ),
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("I can dress Amani in that shirt."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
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

  it("does not reopen the Buffer sheet after it is closed and the same chat is visited again", async () => {
    mockAgentFetch({
      post: {
        conversationId: SAVED_CHAT_ID,
        title: "Prepare the post",
        reply: "Draft is ready for your approval.",
        draftId: DRAFT_ID,
        draft: sampleDraft(),
      },
      detail: defaultDetail("Completed", undefined, sampleDraft()),
    });
    navigation.searchParams = new URLSearchParams("mode=agent");
    const firstVisit = renderApps(<AppsPage />);

    fireEvent.change(await screen.findByLabelText("Message"), {
      target: { value: "Prepare the post" },
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send" })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByRole("dialog", { name: "Post to Buffer" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();

    firstVisit.unmount();
    writePersistedAgentChatId(SAVED_CHAT_ID);
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("Draft is ready for your approval."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("closes Push and clears the persisted switch", async () => {
    writePersistedAgentMode(true);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Close Push" }),
    );

    expect(navigation.replace).toHaveBeenCalledWith("/apps", { scroll: false });
    expect(document.cookie).not.toContain("pakpush-agent-mode=1");
  });

  it("restores tools cards when Push is closed", () => {
    renderApps(<AppsPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Create Flat lay products, sell instantly",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Push" })).not.toBeInTheDocument();
  });

  it("links a finished look to that image’s Library page", async () => {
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
      detail: {
        ...defaultDetail(
          "Completed",
          {
            jobId,
            jobStatus: "completed",
          },
          sampleDraft(),
        ),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "start-on-model",
                name: "start_on_model_generation",
                status: "ok",
                output: { jobId, status: "processing" },
              },
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "ok",
                output: { jobId, status: "completed" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByLabelText("On-model image generated done"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You can look at it", { exact: false }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "here" })).toHaveAttribute(
      "href",
      `/library/on-model/${jobId}`,
    );
  });

  it("keeps an earlier finished look generated after a later look", async () => {
    const firstJobId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const secondJobId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Two looks",
          updatedAt: "2026-12-23T12:00:03.000Z",
        },
      ],
      detail: {
        ...defaultDetail("On-model image created", {
          jobId: secondJobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress Sade in Israel shorts and puffy green jacket",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "start-first",
                name: "start_on_model_generation",
                status: "ok",
                output: { jobId: firstJobId, status: "processing" },
              },
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "ok",
                output: { jobId: firstJobId, status: "completed" },
              },
            ],
          },
          {
            id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
            role: "user",
            content: "Dress Amani in the linen shirt",
            createdAt: "2026-12-23T12:00:02.000Z",
            parts: [],
          },
          {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "start-second",
                name: "start_on_model_generation",
                status: "ok",
                output: { jobId: secondJobId, status: "processing" },
              },
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "running",
                output: { jobId: secondJobId, status: "processing" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findAllByLabelText("On-model image generated done"),
    ).toHaveLength(2);
    expect(
      screen.queryByText("On-model image generation started"),
    ).not.toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "here" });
    expect(links[0]).toHaveAttribute(
      "href",
      `/library/on-model/${firstJobId}`,
    );
    expect(links[1]).toHaveAttribute(
      "href",
      `/library/on-model/${secondJobId}`,
    );
  });

  it("does not link a look that is still generating", async () => {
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
      detail: {
        ...defaultDetail("Creating the on-model image", {
          jobId,
          jobStatus: "processing",
        }),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "running",
                output: { jobId, status: "processing" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByText("On-model image generation started"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "here" })).not.toBeInTheDocument();
    expect(
      screen.queryByText("You can look at it", { exact: false }),
    ).not.toBeInTheDocument();
  });

  it("does not link a failed look", async () => {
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
      detail: {
        ...defaultDetail(null, {
          jobId,
          jobStatus: "failed",
          jobError: "The model photo could not be used.",
        }),
        messages: [
          ...defaultDetail().messages.slice(0, 1),
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image could not be created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "checking-image-status",
                name: "get_generation_status",
                status: "error",
                output: {
                  jobId,
                  status: "failed",
                  error: "The model photo could not be used.",
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByRole("dialog", { name: "On-model image failed" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("On-model image failed").length).toBeGreaterThan(
      1,
    );
    expect(screen.queryByText("Failed")).not.toBeInTheDocument();
    expect(screen.queryByText("Image failed")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "here" })).not.toBeInTheDocument();
    expect(
      screen.queryByText("You can look at it", { exact: false }),
    ).not.toBeInTheDocument();
  });

  it("links each finished look to its own Library image", async () => {
    const firstJobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const secondJobId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress this product on a model",
          updatedAt: "2026-12-23T12:00:03.000Z",
        },
      ],
      detail: {
        ...defaultDetail(
          "Completed",
          {
            jobId: secondJobId,
            jobStatus: "completed",
          },
          sampleDraft(),
        ),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress Amani in the Red Flower Shirt on the Ivory background",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "first-start",
                name: "start_on_model_generation",
                status: "ok",
                output: { jobId: firstJobId, status: "processing" },
              },
              {
                type: "tool",
                id: "first-status",
                name: "get_generation_status",
                status: "ok",
                output: { jobId: firstJobId, status: "completed" },
              },
            ],
          },
          {
            id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
            role: "user",
            content:
              "Dress Ren in the camo pants and the red Nike jacket in the yellow hallway background",
            createdAt: "2026-12-23T12:00:02.000Z",
            parts: [],
          },
          {
            id: "99999999-9999-4999-8999-999999999999",
            role: "assistant",
            content: "The on-model image is being created.",
            createdAt: "2026-12-23T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "second-start",
                name: "start_on_model_generation",
                status: "ok",
                output: { jobId: secondJobId, status: "processing" },
              },
              {
                type: "tool",
                id: "second-status",
                name: "get_generation_status",
                status: "ok",
                output: { jobId: secondJobId, status: "completed" },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    const links = await screen.findAllByRole("link", { name: "here" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", `/library/on-model/${firstJobId}`);
    expect(links[1]).toHaveAttribute("href", `/library/on-model/${secondJobId}`);
  });

  it("writes a caption without opening the sheet until the seller clicks the link", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const caption = "A red Nike jacket with sea blue jeans.";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Dress Diego in the sea blue jeans",
          updatedAt: "2026-12-25T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Dress Diego in the sea blue jeans and red nike jacket",
            createdAt: "2026-12-25T12:00:00.000Z",
            parts: [],
          },
        ],
      },
      post: {
        conversationId: SAVED_CHAT_ID,
        title: "Dress Diego in the sea blue jeans",
        reply: "Caption written",
        draftId: null,
        draft: null,
      },
      postDetail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "user",
            content: "Create a caption",
            createdAt: "2026-12-25T12:00:02.000Z",
            parts: [],
          },
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-25T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption-1",
                name: "generate_caption",
                status: "ok",
                output: {
                  jobId,
                  caption,
                  imageUrl: LIVE_LOOK,
                },
              },
            ],
          },
        ],
      },
      postTools: [
        {
          type: "tool",
          id: "generate-caption-1",
          name: "generate_caption",
          status: "ok",
          output: {
            jobId,
            caption,
            imageUrl: LIVE_LOOK,
          },
        },
      ],
      statuses: ["Writing caption", "Caption written"],
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    fireEvent.change(await screen.findByLabelText("Message"), {
      target: { value: "Create a caption" },
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send" })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect((await screen.findAllByText("Caption written")).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.queryByText("On-model image generation started"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "open push sheet to prepare content" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(caption)).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "open push sheet to prepare content" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Post to Buffer" }),
    ).toBeInTheDocument();
    expect(screen.getByText(LIVE_LOOK)).toBeInTheDocument();
    expect(screen.getByText(caption)).toBeInTheDocument();
  });

  it("still shows Caption written when Claude returns a long reply", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content:
              "Here is a long caption apology about burgundy jackets and patchwork denim.",
            createdAt: "2026-12-25T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption-1",
                name: "generate_caption",
                status: "ok",
                output: {
                  jobId,
                  caption: "A red Nike jacket with sea blue jeans.",
                  imageUrl: LIVE_LOOK,
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect((await screen.findAllByText("Caption written")).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.queryByText("burgundy jackets", { exact: false }),
    ).not.toBeInTheDocument();
  });

  it("opens an older caption link with its own photo and caption", async () => {
    const firstJobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const secondJobId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
    const firstLook = "https://cdn.example.com/diego-look.jpg";
    const secondLook = "https://cdn.example.com/ren-look.jpg";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      detail: {
        ...defaultDetail("On-model image created", {
          jobId: secondJobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-25T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption-1",
                name: "generate_caption",
                status: "ok",
                output: {
                  jobId: firstJobId,
                  caption: "A red Nike jacket with sea blue jeans.",
                  imageUrl: firstLook,
                },
              },
            ],
          },
          {
            id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-25T12:00:06.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption-2",
                name: "generate_caption",
                status: "ok",
                output: {
                  jobId: secondJobId,
                  caption: "Camo pants with a red Nike jacket.",
                  imageUrl: secondLook,
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    const links = await screen.findAllByRole("button", {
      name: "open push sheet to prepare content",
    });
    expect(links).toHaveLength(2);
    fireEvent.click(links[0]!);

    expect(
      await screen.findByRole("dialog", { name: "Post to Buffer" }),
    ).toBeInTheDocument();
    expect(screen.getByText(firstLook)).toBeInTheDocument();
    expect(
      screen.getByText("A red Nike jacket with sea blue jeans."),
    ).toBeInTheDocument();
    expect(screen.queryByText(secondLook)).not.toBeInTheDocument();
  });

  it("does not open the post sheet when revisiting a caption chat", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    mockAgentFetch({
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-25T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption-1",
                name: "generate_caption",
                status: "ok",
                output: {
                  jobId,
                  caption: "A red Nike jacket with sea blue jeans.",
                  imageUrl: LIVE_LOOK,
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    expect(
      await screen.findByRole("button", {
        name: "open push sheet to prepare content",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("reopens the saved caption draft instead of a fresh caption sheet", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const savedDraft = {
      ...sampleDraft(),
      channels: {
        "ch-ig": {
          ...sampleDraft().channels["ch-ig"],
          caption: "Saved linen look",
        },
      },
    };
    mockAgentFetch({
      captionSheetDraft: savedDraft,
      detail: {
        ...defaultDetail("On-model image created", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-25T12:00:03.000Z",
            parts: [
              {
                type: "tool",
                id: "generate-caption-1",
                name: "generate_caption",
                status: "ok",
                output: {
                  jobId,
                  caption: "A red Nike jacket with sea blue jeans.",
                  imageUrl: LIVE_LOOK,
                  draftId: DRAFT_ID,
                },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    navigation.searchParams = new URLSearchParams("mode=agent");
    renderApps(<AppsPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "open push sheet to prepare content",
      }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Post to Buffer" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Saved linen look")).toBeInTheDocument();
    expect(screen.getByText(`Saved draft ${DRAFT_ID}`)).toBeInTheDocument();
    expect(
      screen.queryByText("A red Nike jacket with sea blue jeans."),
    ).not.toBeInTheDocument();
  });
});

describe("Persistent Push dock", () => {
  beforeEach(() => {
    navigation.pathname = "/apps";
    navigation.searchParams = new URLSearchParams();
    navigation.replace.mockReset();
    writePersistedAgentMode(false);
    writePersistedAgentChatId(null);
    generationState.data = null;
    generationState.isSuccess = false;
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

  function openSavedLookChat() {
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
    writePersistedAgentMode(true);
    useAgentChatStore.setState({
      conversationId: SAVED_CHAT_ID,
      hydrated: true,
    });
  }

  it("shows the Push launcher on Catalog and hides it on studio pages", () => {
    navigation.pathname = "/catalog";
    const catalog = renderApps(<p>Catalog</p>);
    expect(screen.getByRole("button", { name: "Open Push" })).toBeInTheDocument();
    catalog.unmount();

    for (const pathname of [
      "/on-model",
      "/flat-lay",
      "/studio",
      "/models",
      "/image-reference",
    ]) {
      navigation.pathname = pathname;
      const studio = renderApps(<p>{pathname}</p>);
      expect(
        screen.queryByRole("button", { name: "Open Push" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Push" }),
      ).not.toBeInTheDocument();
      studio.unmount();
    }
  });

  it("opens Push on Catalog without changing the Catalog URL", () => {
    navigation.pathname = "/catalog";
    navigation.searchParams = new URLSearchParams("type=top");
    renderApps(<p>Catalog</p>);

    fireEvent.click(screen.getByRole("button", { name: "Open Push" }));

    expect(navigation.replace).not.toHaveBeenCalled();
    expect(document.cookie).toContain("pakpush-agent-mode=1");
    expect(navigation.searchParams.get("type")).toBe("top");
  });

  it("closes Push on Catalog and keeps Catalog visible", async () => {
    navigation.pathname = "/catalog";
    writePersistedAgentMode(true);
    renderApps(<p>Catalog stays here</p>);

    fireEvent.click(await screen.findByRole("button", { name: "Close Push" }));

    expect(screen.getByText("Catalog stays here")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Push" })).toBeInTheDocument();
    expect(navigation.replace).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain("pakpush-agent-mode=1");
  });

  it("does not let a leftover Home mode query reopen Push after close", async () => {
    navigation.pathname = "/catalog";
    writePersistedAgentMode(true);
    const view = renderApps(<p>Catalog</p>);

    fireEvent.click(await screen.findByRole("button", { name: "Close Push" }));

    navigation.pathname = "/apps";
    navigation.searchParams = new URLSearchParams("mode=agent");
    view.rerenderApps(<AppsPage />);

    expect(screen.getByRole("button", { name: "Open Push" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Push" })).not.toBeInTheDocument();
  });

  it("keeps the same chat from Home to Catalog to On-model to Library", async () => {
    openSavedLookChat();
    navigation.searchParams = new URLSearchParams("mode=agent");
    const view = renderApps(<AppsPage />);

    expect(await screen.findByRole("heading", { name: "Push" })).toBeInTheDocument();
    expect(
      await screen.findByText("Dress Amani in the linen shirt"),
    ).toBeInTheDocument();
    expect(useAgentChatStore.getState().conversationId).toBe(SAVED_CHAT_ID);

    const continueCalls = () =>
      vi.mocked(fetch).mock.calls.filter(
        ([url, init]) =>
          url === `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue` &&
          (init as RequestInit | undefined)?.method === "POST",
      );

    for (const pathname of ["/catalog", "/on-model", "/library", "/apps"]) {
      navigation.pathname = pathname;
      view.rerenderApps(<p>{pathname}</p>);

      if (pathname === "/on-model") {
        expect(
          screen.queryByRole("heading", { name: "Push" }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByRole("button", { name: "Open Push" }),
        ).not.toBeInTheDocument();
      } else {
        expect(screen.getByRole("heading", { name: "Push" })).toBeInTheDocument();
        expect(
          screen.getByText("Dress Amani in the linen shirt"),
        ).toBeInTheDocument();
      }
      expect(useAgentChatStore.getState().conversationId).toBe(SAVED_CHAT_ID);
    }

    expect(continueCalls()).toHaveLength(0);
    expect(screen.queryByText("Caption written")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Post to Buffer" }),
    ).not.toBeInTheDocument();
  });

  it("keeps polling a creating look across pages without continuing", async () => {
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
    writePersistedAgentMode(true);
    useAgentChatStore.setState({
      conversationId: SAVED_CHAT_ID,
      hydrated: true,
    });
    const view = renderApps(<AppsPage />);

    expect(
      await screen.findByText("On-model image generation started"),
    ).toBeInTheDocument();

    navigation.pathname = "/library";
    view.rerenderApps(<p>Library</p>);

    expect(
      screen.getByText("On-model image generation started"),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("does not continue again after a caption when the path changes", async () => {
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    generationState.data = { status: "completed", error: null };
    mockAgentFetch({
      conversations: [
        {
          id: SAVED_CHAT_ID,
          title: "Create a caption",
          updatedAt: "2026-12-23T12:00:01.000Z",
        },
      ],
      detail: {
        ...defaultDetail("Caption written", {
          jobId,
          jobStatus: "completed",
        }),
        messages: [
          {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            role: "user",
            content: "Create a caption",
            createdAt: "2026-12-23T12:00:00.000Z",
            parts: [],
          },
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            role: "assistant",
            content: "Caption written",
            createdAt: "2026-12-23T12:00:01.000Z",
            parts: [
              {
                type: "tool",
                id: "caption-1",
                name: "generate_caption",
                status: "ok",
                output: { jobId, caption: "Linen shirt for warm days." },
              },
            ],
          },
        ],
      },
    });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    writePersistedAgentMode(true);
    useAgentChatStore.setState({
      conversationId: SAVED_CHAT_ID,
      hydrated: true,
    });
    const view = renderApps(<AppsPage />);

    expect((await screen.findAllByText("Caption written")).length).toBeGreaterThan(
      0,
    );

    navigation.pathname = "/drafts";
    view.rerenderApps(<p>Drafts</p>);

    expect(screen.getAllByText("Caption written").length).toBeGreaterThan(0);
    expect(fetch).not.toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${SAVED_CHAT_ID}/continue`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("hydrates the saved chat after a refresh-style remount", async () => {
    openSavedLookChat();
    useAgentChatStore.setState({ conversationId: null, hydrated: false });
    writePersistedAgentChatId(SAVED_CHAT_ID);
    writePersistedAgentMode(true);
    renderApps(<p>Catalog</p>);

    expect(await screen.findByRole("heading", { name: "Push" })).toBeInTheDocument();
    expect(
      await screen.findByText("Dress Amani in the linen shirt"),
    ).toBeInTheDocument();
    expect(useAgentChatStore.getState().conversationId).toBe(SAVED_CHAT_ID);
  });

  it("does not overwrite an already hydrated conversation", () => {
    writePersistedAgentChatId("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
    useAgentChatStore.setState({
      conversationId: SAVED_CHAT_ID,
      hydrated: true,
    });

    renderApps(<p>Catalog</p>);

    expect(useAgentChatStore.getState().conversationId).toBe(SAVED_CHAT_ID);
  });

  it("does not render Push on landing, sign-in, or sign-up paths", () => {
    for (const pathname of ["/", "/sign-in", "/sign-up"]) {
      navigation.pathname = pathname;
      const view = renderApps(<p>{pathname}</p>);
      expect(
        screen.queryByRole("button", { name: "Open Push" }),
      ).not.toBeInTheDocument();
      view.unmount();
    }
  });

  it("does not show Push on a studio page even when a look chat is open", async () => {
    openSavedLookChat();
    navigation.pathname = "/on-model";
    renderApps(<p>On-model studio</p>);

    expect(screen.getByText("On-model studio")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Open Push" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Push" }),
    ).not.toBeInTheDocument();
    expect(useAgentChatStore.getState().conversationId).toBe(SAVED_CHAT_ID);
  });
});
