import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrandView } from "@/features/brand/components/brand-view";
import { useBrandSettings } from "@/hooks/brand/use-brand-settings";
import { useUpsertBrandSettings } from "@/hooks/brand/use-upsert-brand-settings";

vi.mock("@/hooks/brand/use-brand-settings", () => ({
  useBrandSettings: vi.fn(),
}));

vi.mock("@/hooks/brand/use-upsert-brand-settings", () => ({
  useUpsertBrandSettings: vi.fn(),
}));

const useBrandSettingsMock = vi.mocked(useBrandSettings);
const useUpsertBrandSettingsMock = vi.mocked(useUpsertBrandSettings);

const mutateAsync = vi.fn();

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("BrandView", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue({
      backgroundPreset: "ivory",
      onModelBackgroundSceneId: null,
      modelId: "amani",
      updatedAt: "2026-06-01T12:00:00.000Z",
    });

    useBrandSettingsMock.mockReturnValue({
      data: {
        backgroundPreset: null,
        onModelBackgroundSceneId: null,
        modelId: null,
        updatedAt: null,
      },
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useBrandSettings>);

    useUpsertBrandSettingsMock.mockReturnValue({
      mutateAsync,
      isPending: false,
      isError: false,
      isSuccess: false,
      reset: vi.fn(),
    } as unknown as ReturnType<typeof useUpsertBrandSettings>);
  });

  it("saves selected background and model", async () => {
    renderWithQuery(<BrandView />);

    fireEvent.click(screen.getByRole("radio", { name: "Ivory" }));
    fireEvent.click(screen.getByRole("button", { name: "Select Amani" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        backgroundPreset: "ivory",
        onModelBackgroundSceneId: null,
        modelId: "amani",
      });
    });
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("shows a spinner beside Saving while save is pending", () => {
    useUpsertBrandSettingsMock.mockReturnValue({
      mutateAsync,
      isPending: true,
      isError: false,
      isSuccess: false,
      reset: vi.fn(),
    } as unknown as ReturnType<typeof useUpsertBrandSettings>);

    renderWithQuery(<BrandView />);

    const saveButton = screen.getByRole("button", { name: "Saving…" });
    expect(saveButton).toBeDisabled();
    expect(saveButton.querySelector(".animate-spin")).toBeTruthy();
  });

  it("can clear draft defaults before saving", async () => {
    useBrandSettingsMock.mockReturnValue({
      data: {
        backgroundPreset: "terracotta",
        onModelBackgroundSceneId: "yellow-lamp",
        modelId: "diego",
        updatedAt: "2026-06-01T12:00:00.000Z",
      },
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useBrandSettings>);

    renderWithQuery(<BrandView />);

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear scene" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear model" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        backgroundPreset: null,
        onModelBackgroundSceneId: null,
        modelId: null,
      });
    });
  });
});
