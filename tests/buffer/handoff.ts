import { describe, expect, it } from "vitest";
import { bufferHandoffIsCurrent, bufferHandoffOutcome } from "@/features/image-reference/lib/buffer-handoff";

describe("Buffer handoff", () => {
  it("keeps the post form closed until a social account is confirmed", () => {
    expect(
      bufferHandoffOutcome({
        connectionFailed: false,
        connected: true,
        channelsFailed: false,
        channelCount: 0,
        hasLook: true,
      }),
    ).toBe("waiting");
  });

  it("opens the post form when the check finds an account and a look", () => {
    expect(
      bufferHandoffOutcome({
        connectionFailed: false,
        connected: true,
        channelsFailed: false,
        channelCount: 1,
        hasLook: true,
      }),
    ).toBe("composer");
  });

  it("asks for a look when an account is ready and no look is", () => {
    expect(
      bufferHandoffOutcome({
        connectionFailed: false,
        connected: true,
        channelsFailed: false,
        channelCount: 1,
        hasLook: false,
      }),
    ).toBe("need_look");
  });

  it("returns to the connect step when nothing is saved", () => {
    expect(
      bufferHandoffOutcome({
        connectionFailed: false,
        connected: false,
        channelsFailed: false,
        channelCount: 0,
        hasLook: true,
      }),
    ).toBe("connect");
  });

  it("reports a failed check for the connection or the accounts", () => {
    expect(
      bufferHandoffOutcome({
        connectionFailed: true,
        connected: false,
        channelsFailed: false,
        channelCount: 0,
        hasLook: false,
      }),
    ).toBe("failed");
    expect(
      bufferHandoffOutcome({
        connectionFailed: false,
        connected: true,
        channelsFailed: true,
        channelCount: 0,
        hasLook: true,
      }),
    ).toBe("failed");
  });

  it("ignores a handoff result after a newer check has started", () => {
    expect(bufferHandoffIsCurrent(1, 1)).toBe(true);
    expect(bufferHandoffIsCurrent(1, 2)).toBe(false);
  });
});
