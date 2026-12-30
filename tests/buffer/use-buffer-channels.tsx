import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { bufferKeys } from "@/lib/query/keys";
import type { BufferChannel } from "@/schemas/buffer/buffer.schema";

const { listBufferChannelsQueryMock } = vi.hoisted(() => ({
  listBufferChannelsQueryMock: vi.fn(),
}));

vi.unmock("@/hooks/buffer/use-buffer-channels");

vi.mock("@/server/queries/buffer/list-buffer-channels", () => ({
  listBufferChannelsQuery: listBufferChannelsQueryMock,
}));

import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";

const cachedChannel: BufferChannel = {
  id: "channel-cached",
  name: "Cached Instagram",
  service: "instagram",
  organizationName: "Pak",
};

const liveChannel: BufferChannel = {
  id: "channel-live",
  name: "Live Instagram",
  service: "instagram",
  organizationName: "Pak",
};

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useBufferChannels refresh", () => {
  beforeEach(() => {
    listBufferChannelsQueryMock.mockReset();
    listBufferChannelsQueryMock.mockImplementation(async (force = false) =>
      force ? [liveChannel] : [cachedChannel],
    );
  });

  it("asks Buffer for a live list even when channels are already cached", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(bufferKeys.channels(), [cachedChannel]);

    const { result } = renderHook(() => useBufferChannels(true), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => {
      expect(result.current.data).toEqual([cachedChannel]);
    });

    const refreshed = await result.current.refresh();

    expect(listBufferChannelsQueryMock).toHaveBeenCalledWith(true);
    expect(refreshed).toEqual({ data: [liveChannel], isError: false });
    expect(queryClient.getQueryData(bufferKeys.channels())).toEqual([
      liveChannel,
    ]);
    await waitFor(() => {
      expect(result.current.data).toEqual([liveChannel]);
    });
  });
});
