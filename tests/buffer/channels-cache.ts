import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const channelCache = vi.hoisted(() => ({
  readBufferChannelsCache: vi.fn(),
  writeBufferChannelsCache: vi.fn(),
  readBufferConnectionTokens: vi.fn(),
  replaceBufferConnectionTokens: vi.fn(),
  listBufferOrganizations: vi.fn(),
  listBufferChannelsForOrganization: vi.fn(),
  refreshBufferAccessToken: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/services/buffer/buffer-connection.service", () => ({
  readBufferChannelsCache: channelCache.readBufferChannelsCache,
  writeBufferChannelsCache: channelCache.writeBufferChannelsCache,
  readBufferConnectionTokens: channelCache.readBufferConnectionTokens,
  replaceBufferConnectionTokens: channelCache.replaceBufferConnectionTokens,
}));

vi.mock("@/lib/buffer/client", () => {
  class BufferHttpError extends Error {
    readonly status: number;

    constructor(status: number) {
      super("Buffer request failed.");
      this.name = "BufferHttpError";
      this.status = status;
    }
  }

  return {
    BufferHttpError,
    listBufferOrganizations: channelCache.listBufferOrganizations,
    listBufferChannelsForOrganization:
      channelCache.listBufferChannelsForOrganization,
    refreshBufferAccessToken: channelCache.refreshBufferAccessToken,
  };
});

import { listBufferChannels } from "@/services/buffer/buffer-post.service";

const cachedChannel = {
  id: "channel-cached",
  name: "Cached Instagram",
  service: "instagram",
  organizationName: "Pak",
};

const liveChannel = {
  id: "channel-live",
  name: "Live Instagram",
  service: "instagram",
  avatar: null,
};

describe("Buffer channel cache", () => {
  beforeEach(() => {
    channelCache.readBufferChannelsCache.mockReset();
    channelCache.writeBufferChannelsCache.mockReset();
    channelCache.readBufferConnectionTokens.mockReset();
    channelCache.replaceBufferConnectionTokens.mockReset();
    channelCache.listBufferOrganizations.mockReset();
    channelCache.listBufferChannelsForOrganization.mockReset();
    channelCache.refreshBufferAccessToken.mockReset();

    channelCache.readBufferConnectionTokens.mockResolvedValue({
      access_token: "access-token",
      refresh_token: "refresh-token",
      expires_at: "2099-01-01T00:00:00.000Z",
    });
    channelCache.listBufferOrganizations.mockResolvedValue([
      { id: "org-1", name: "Pak" },
    ]);
    channelCache.listBufferChannelsForOrganization.mockResolvedValue([
      liveChannel,
    ]);
    channelCache.writeBufferChannelsCache.mockResolvedValue(undefined);
  });

  it("returns the DB cache when force is false", async () => {
    channelCache.readBufferChannelsCache.mockResolvedValue({
      channels: [cachedChannel],
      fetchedAt: "2026-01-01T00:00:00.000Z",
    });

    const channels = await listBufferChannels("user-1");

    expect(channels).toEqual([cachedChannel]);
    expect(channelCache.listBufferOrganizations).not.toHaveBeenCalled();
    expect(channelCache.writeBufferChannelsCache).not.toHaveBeenCalled();
  });

  it("hits Buffer and rewrites the cache when force is true", async () => {
    channelCache.readBufferChannelsCache.mockResolvedValue({
      channels: [cachedChannel],
      fetchedAt: "2026-01-01T00:00:00.000Z",
    });

    const channels = await listBufferChannels("user-1", { force: true });

    expect(channels).toEqual([
      {
        ...liveChannel,
        organizationName: "Pak",
      },
    ]);
    expect(channelCache.readBufferChannelsCache).not.toHaveBeenCalled();
    expect(channelCache.listBufferOrganizations).toHaveBeenCalledWith(
      "access-token",
    );
    expect(channelCache.writeBufferChannelsCache).toHaveBeenCalledWith(
      "user-1",
      [
        {
          ...liveChannel,
          organizationName: "Pak",
        },
      ],
    );
  });

  it("fetches live channels when the DB cache is empty", async () => {
    channelCache.readBufferChannelsCache.mockResolvedValue(null);

    const channels = await listBufferChannels("user-1");

    expect(channels).toEqual([
      {
        ...liveChannel,
        organizationName: "Pak",
      },
    ]);
    expect(channelCache.writeBufferChannelsCache).toHaveBeenCalled();
  });

  it("clears the channel snapshot when saving a Buffer connection", () => {
    const source = readFileSync(
      path.join(
        process.cwd(),
        "services/buffer/buffer-connection.service.ts",
      ),
      "utf8",
    );

    expect(source).toMatch(/channels:\s*\[\]/);
    expect(source).toMatch(/channels_fetched_at:\s*null/);
  });

  it("warms only connection status in the app shell", () => {
    const source = readFileSync(
      path.join(
        process.cwd(),
        "features/buffer/components/buffer-connection-warmup.tsx",
      ),
      "utf8",
    );

    expect(source).toContain("useBufferConnection");
    expect(source).not.toContain("useBufferChannels");
    expect(source).not.toContain("listBufferChannels");
  });

  it("keeps React Query channel staleTime infinite and refreshes with force", () => {
    const source = readFileSync(
      path.join(process.cwd(), "hooks/buffer/use-buffer-channels.ts"),
      "utf8",
    );

    expect(source).toContain("staleTime: Infinity");
    expect(source).toContain("listBufferChannelsQuery(false)");
    expect(source).toContain("listBufferChannelsQuery(true)");
    expect(source).not.toContain("fetchQuery");
  });

  it("forces live channel membership before publish", () => {
    const source = readFileSync(
      path.join(process.cwd(), "services/buffer/buffer-publish.service.ts"),
      "utf8",
    );

    expect(source).toContain("listBufferChannels(userId, { force: true })");
  });

  it("forces a live channel refresh from Media Posts account refresh", () => {
    const source = readFileSync(
      path.join(
        process.cwd(),
        "features/media-posts/components/media-posts-view.tsx",
      ),
      "utf8",
    );

    expect(source).toContain("channelsQuery.refresh()");
    expect(source).not.toContain("channelsQuery.refetch()");
  });
});
