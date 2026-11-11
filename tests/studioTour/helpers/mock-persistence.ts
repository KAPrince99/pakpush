import { vi } from "vitest";
import type { TourStorage } from "@/features/studio-tour/storage";

export function createMockTourPersistence(options?: {
  dismissed?: boolean;
  enabled?: boolean;
}) {
  const storage: TourStorage = {
    isDismissed: vi.fn(() => options?.dismissed ?? false),
    dismiss: vi.fn(),
  };

  return {
    storage,
    enabled: options?.enabled ?? true,
    ready: true,
    isSignedIn: true,
    status: options?.dismissed ? ("completed" as const) : ("not_started" as const),
    resetForReplay: vi.fn(async () => ({
      studioKey: "flat_lay" as const,
      status: "not_started" as const,
      completedAt: null,
      updatedAt: null,
    })),
  };
}

export function mockStudioTourPersistence(
  factory: () => ReturnType<typeof createMockTourPersistence> = createMockTourPersistence,
) {
  vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
    useStudioTourPersistence: () => factory(),
  }));
}
