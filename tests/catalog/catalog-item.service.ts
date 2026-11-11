import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const tables = vi.hoisted(() => {
  const rows: Record<string, unknown>[] = [];
  const uploads: { path: string; body: Buffer }[] = [];
  const removed: string[] = [];

  function reset() {
    rows.length = 0;
    uploads.length = 0;
    removed.length = 0;
  }

  function createAdminSupabaseClient() {
    return {
      from(table: "user_catalog_items") {
        if (table !== "user_catalog_items") {
          throw new Error(`Unexpected table ${table}`);
        }

        const filters: { column: string; value: unknown }[] = [];
        let insertPayload: Record<string, unknown> | null = null;
        let updatePayload: Record<string, unknown> | null = null;
        let action: "select" | "insert" | "update" | "delete" = "select";

        const builder = {
          select() {
            return builder;
          },
          insert(payload: Record<string, unknown>) {
            action = "insert";
            insertPayload = payload;
            return builder;
          },
          update(payload: Record<string, unknown>) {
            action = "update";
            updatePayload = payload;
            return builder;
          },
          delete() {
            action = "delete";
            return builder;
          },
          eq(column: string, value: unknown) {
            filters.push({ column, value });
            return builder;
          },
          order() {
            return builder;
          },
          maybeSingle() {
            const row = rows.find((entry) =>
              filters.every((filter) => entry[filter.column] === filter.value),
            );
            return Promise.resolve({ data: row ?? null, error: null });
          },
          single() {
            if (action === "insert" && insertPayload) {
              const row = {
                created_at: "2026-06-01T12:00:00.000Z",
                updated_at: "2026-06-01T12:00:00.000Z",
                ...insertPayload,
              };
              rows.unshift(row);
              return Promise.resolve({ data: row, error: null });
            }

            if (action === "update" && updatePayload) {
              const index = rows.findIndex((entry) =>
                filters.every((filter) => entry[filter.column] === filter.value),
              );
              if (index < 0) {
                return Promise.resolve({
                  data: null,
                  error: { message: "missing" },
                });
              }
              rows[index] = { ...rows[index], ...updatePayload };
              return Promise.resolve({ data: rows[index], error: null });
            }

            return Promise.resolve({
              data: null,
              error: { message: "unexpected" },
            });
          },
          then(
            onFulfilled: (value: {
              data: unknown;
              error: null | { message: string };
            }) => unknown,
            onRejected?: (reason: unknown) => unknown,
          ) {
            if (action === "delete") {
              const kept = rows.filter(
                (row) =>
                  !filters.every((filter) => row[filter.column] === filter.value),
              );
              rows.length = 0;
              rows.push(...kept);
              return Promise.resolve({ data: null, error: null }).then(
                onFulfilled,
                onRejected,
              );
            }

            const data = rows.filter((row) =>
              filters.every((filter) => row[filter.column] === filter.value),
            );
            return Promise.resolve({ data, error: null }).then(
              onFulfilled,
              onRejected,
            );
          },
        };

        return builder;
      },
      storage: {
        from() {
          return {
            upload(path: string, body: Buffer) {
              uploads.push({ path, body });
              return Promise.resolve({ error: null });
            },
            remove(paths: string[]) {
              removed.push(...paths);
              return Promise.resolve({ error: null });
            },
            getPublicUrl(path: string) {
              return {
                data: {
                  publicUrl: `https://cdn.example.com/storage/v1/object/public/generations/${path}`,
                },
              };
            },
          };
        },
      },
    };
  }

  return { rows, uploads, removed, reset, createAdminSupabaseClient };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

import {
  createCatalogItem,
  deleteCatalogItem,
  listCatalogItemsForUser,
  updateCatalogItem,
} from "@/services/catalog/catalog-item.service";

function makeFile(name = "bag.jpg") {
  return new File([Uint8Array.from([1, 2, 3, 4])], name, {
    type: "image/jpeg",
  });
}

describe("catalog item service", () => {
  beforeEach(() => {
    tables.reset();
  });

  it("creates a catalog item with photo name and type", async () => {
    const item = await createCatalogItem("user-1", {
      name: "Canvas tote",
      type: "product",
      file: makeFile(),
    });

    expect(item.name).toBe("Canvas tote");
    expect(item.type).toBe("product");
    expect(item.imageUrl).toContain("/catalog/");
    expect(tables.rows).toHaveLength(1);
    expect(tables.uploads).toHaveLength(1);
  });

  it("lists items for the user newest first", async () => {
    await createCatalogItem("user-1", {
      name: "First",
      type: "top",
      file: makeFile("a.jpg"),
    });
    await createCatalogItem("user-1", {
      name: "Second",
      type: "bottom",
      file: makeFile("b.jpg"),
    });

    const items = await listCatalogItemsForUser("user-1");
    expect(items.map((item) => item.name)).toEqual(["Second", "First"]);
  });

  it("updates name and type without a new file", async () => {
    const created = await createCatalogItem("user-1", {
      name: "Old name",
      type: "product",
      file: makeFile(),
    });

    const updated = await updateCatalogItem("user-1", {
      id: created.id,
      name: "New name",
      type: "top",
    });

    expect(updated.name).toBe("New name");
    expect(updated.type).toBe("top");
    expect(updated.imageUrl).toBe(created.imageUrl);
  });

  it("rejects invalid types", async () => {
    await expect(
      createCatalogItem("user-1", {
        name: "Bad",
        type: "bag" as "product",
        file: makeFile(),
      }),
    ).rejects.toThrow();
  });

  it("deletes the row and storage object", async () => {
    const created = await createCatalogItem("user-1", {
      name: "Delete me",
      type: "product",
      file: makeFile(),
    });

    await deleteCatalogItem("user-1", created.id);

    expect(tables.rows).toHaveLength(0);
    expect(tables.removed.length).toBeGreaterThan(0);
  });
});
