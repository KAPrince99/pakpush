import { describe, expect, it } from "vitest";
import { classifyBufferReturnTicket } from "@/lib/buffer/return-ticket";

const ticket = {
  state: "state-value",
  storedState: "state-value",
  codeVerifier: "verifier-value",
  storedUserId: "user-1",
  currentUserId: "user-1",
};

describe("Buffer return ticket", () => {
  it("calls a missing ticket expired", () => {
    expect(
      classifyBufferReturnTicket({
        ...ticket,
        storedState: undefined,
        codeVerifier: undefined,
        storedUserId: undefined,
      }),
    ).toBe("expired");
  });

  it("calls a replaced ticket a mismatch", () => {
    expect(
      classifyBufferReturnTicket({
        ...ticket,
        state: "other-state",
      }),
    ).toBe("mismatch");
    expect(
      classifyBufferReturnTicket({
        ...ticket,
        currentUserId: "user-2",
      }),
    ).toBe("mismatch");
  });

  it("accepts the ticket from this visit", () => {
    expect(classifyBufferReturnTicket(ticket)).toBe("ok");
  });
});