import { describe, expect, it } from "vitest";
import { bufferStudioStatus } from "@/features/image-reference/lib/buffer-studio-status";

const known = {
  connectionPending: false,
  connectionFailed: false,
  connected: false,
  channelsPending: false,
  channelsFailed: false,
  channelCount: 0,
};

describe("Buffer studio status", () => {
  it("waits while the connection or the accounts are still loading", () => {
    expect(bufferStudioStatus({ ...known, connectionPending: true })).toBe(
      "checking",
    );
    expect(
      bufferStudioStatus({
        ...known,
        connected: true,
        channelsPending: true,
      }),
    ).toBe("checking");
  });

  it("says there is no Buffer connection", () => {
    expect(bufferStudioStatus(known)).toBe("not_connected");
  });

  it("says Buffer is connected when no social account has come back", () => {
    expect(bufferStudioStatus({ ...known, connected: true })).toBe(
      "connected_no_channels",
    );
  });

  it("is ready only after at least one social account is returned", () => {
    expect(
      bufferStudioStatus({ ...known, connected: true, channelCount: 1 }),
    ).toBe("ready");
  });

  it("says the check failed when the connection or the accounts cannot be loaded", () => {
    expect(bufferStudioStatus({ ...known, connectionFailed: true })).toBe(
      "connection_error",
    );
    expect(
      bufferStudioStatus({
        ...known,
        connected: true,
        channelsFailed: true,
        channelCount: 2,
      }),
    ).toBe("connection_error");
  });
});
