import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogView } from "@/features/catalog/components/catalog-view";
import { useCatalogItems } from "@/hooks/catalog/use-catalog-items";
import { useCreateCatalogItem } from "@/hooks/catalog/use-create-catalog-item";
import { useDeleteCatalogItem } from "@/hooks/catalog/use-delete-catalog-item";
import { useUpdateCatalogItem } from "@/hooks/catalog/use-update-catalog-item";

vi.mock("@/hooks/catalog/use-catalog-items", () => ({
  useCatalogItems: vi.fn(),
}));

vi.mock("@/hooks/catalog/use-create-catalog-item", () => ({
  useCreateCatalogItem: vi.fn(),
}));

vi.mock("@/hooks/catalog/use-update-catalog-item", () => ({
  useUpdateCatalogItem: vi.fn(),
}));

vi.mock("@/hooks/catalog/use-delete-catalog-item", () => ({
  useDeleteCatalogItem: vi.fn(),
}));

const useCatalogItemsMock = vi.mocked(useCatalogItems);
const useCreateCatalogItemMock = vi.mocked(useCreateCatalogItem);
const useUpdateCatalogItemMock = vi.mocked(useUpdateCatalogItem);
const useDeleteCatalogItemMock = vi.mocked(useDeleteCatalogItem);

const createMutateAsync = vi.fn();
const deleteMutateAsync = vi.fn();

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("CatalogView", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    createMutateAsync.mockReset();
    deleteMutateAsync.mockReset();

    useCatalogItemsMock.mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useCatalogItems>);

    useCreateCatalogItemMock.mockReturnValue({
      mutateAsync: createMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useCreateCatalogItem>);

    useUpdateCatalogItemMock.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateCatalogItem>);

    useDeleteCatalogItemMock.mockReturnValue({
      mutateAsync: deleteMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useDeleteCatalogItem>);
  });

  it("shows empty state and opens the add form", () => {
    renderWithQuery(<CatalogView />);

    expect(screen.getByRole("heading", { name: "No items yet" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add item" }));
    expect(screen.getByRole("heading", { name: "Add item" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Product" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("lists items and confirms delete", async () => {
    useCatalogItemsMock.mockReturnValue({
      data: [
        {
          id: "item-1",
          name: "Canvas tote",
          type: "product",
          imageUrl: "https://cdn.example.com/tote.jpg",
          createdAt: "2026-06-01T12:00:00.000Z",
          updatedAt: "2026-06-01T12:00:00.000Z",
        },
      ],
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useCatalogItems>);

    deleteMutateAsync.mockResolvedValue({ id: "item-1" });

    renderWithQuery(<CatalogView />);

    expect(screen.getByText("Canvas tote")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Canvas tote" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deleteMutateAsync).toHaveBeenCalledWith({ id: "item-1" });
    });
  });

  it("shows Saving spinner while create is pending", () => {
    useCreateCatalogItemMock.mockReturnValue({
      mutateAsync: createMutateAsync,
      isPending: true,
    } as unknown as ReturnType<typeof useCreateCatalogItem>);

    renderWithQuery(<CatalogView />);
    fireEvent.click(screen.getByRole("button", { name: "Add item" }));

    const saveButton = screen.getByRole("button", { name: "Saving…" });
    expect(saveButton).toBeDisabled();
    expect(saveButton.querySelector(".animate-spin")).toBeTruthy();
  });
});
