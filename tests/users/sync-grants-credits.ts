import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  authMock,
  currentUserMock,
  ensureCreditWalletMock,
  fromMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  currentUserMock: vi.fn(),
  ensureCreditWalletMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: authMock,
  currentUser: currentUserMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({ from: fromMock }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({ from: fromMock }),
}));

vi.mock("@/services/usage", () => ({
  ensureCreditWallet: ensureCreditWalletMock,
}));

import {
  requireCurrentUser,
  syncCurrentUser,
} from "@/services/users/user.service";

const userRow = {
  id: "user-1",
  clerk_id: "clerk_1",
  email: "a@example.com",
  full_name: "Ada",
  avatar_url: null,
  plan: "free" as const,
  created_at: "2026-06-01T12:00:00.000Z",
  updated_at: "2026-06-01T12:00:00.000Z",
};

describe("user sync grants starter credits", () => {
  beforeEach(() => {
    authMock.mockReset();
    currentUserMock.mockReset();
    ensureCreditWalletMock.mockReset();
    fromMock.mockReset();
    ensureCreditWalletMock.mockResolvedValue({
      balance: 20,
      updatedAt: userRow.updated_at,
      periodKey: "2026-06",
    });
  });

  it("ensures a credit wallet after syncCurrentUser", async () => {
    currentUserMock.mockResolvedValue({
      id: "clerk_1",
      fullName: "Ada",
      imageUrl: "",
      primaryEmailAddress: { emailAddress: "a@example.com" },
    });

    fromMock.mockImplementation((table: string) => {
      if (table !== "users") {
        throw new Error(`Unexpected table ${table}`);
      }

      return {
        upsert() {
          return this;
        },
        select() {
          return this;
        },
        single() {
          return Promise.resolve({ data: userRow, error: null });
        },
      };
    });

    await expect(syncCurrentUser()).resolves.toEqual(userRow);
    expect(ensureCreditWalletMock).toHaveBeenCalledWith("user-1");
  });

  it("ensures a credit wallet for existing requireCurrentUser", async () => {
    authMock.mockResolvedValue({ userId: "clerk_1" });

    fromMock.mockImplementation((table: string) => {
      if (table !== "users") {
        throw new Error(`Unexpected table ${table}`);
      }

      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle() {
          return Promise.resolve({ data: userRow, error: null });
        },
      };
    });

    await expect(requireCurrentUser()).resolves.toEqual(userRow);
    expect(ensureCreditWalletMock).toHaveBeenCalledWith("user-1");
  });
});
