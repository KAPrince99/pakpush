import { describe, expect, it } from "vitest";
import { findByName } from "@/services/agent/find-by-name";

const catalog = [
  { id: "item-1", name: "Red Flower Shirt", type: "top" },
  { id: "item-2", name: "Puffy green Jacket", type: "top" },
  { id: "item-3", name: "Camo Pants", type: "bottom" },
];

describe("find by name", () => {
  it("finds one model by the name the seller used", () => {
    const result = findByName({
      entries: [
        { id: "amani", name: "Amani" },
        { id: "sade", name: "Sade" },
      ],
      name: "Amani",
      toOption: (model) => ({ name: model.name }),
      kindWords: ["model"],
    });

    expect(result).toEqual({
      outcome: "found",
      query: "Amani",
      match: { id: "amani", name: "Amani" },
      options: [],
    });
  });

  it("matches a red top without inventing an id when several tops fit", () => {
    const result = findByName({
      entries: catalog,
      name: "green top",
      toOption: (item) => ({ name: item.name, type: item.type }),
      kindWords: ["top", "bottom"],
      narrow: (entries, queryTokens) => {
        const wantsBottom = queryTokens.includes("bottom");
        const wantsTop = queryTokens.includes("top");
        if (wantsBottom === wantsTop) {
          return entries;
        }
        return entries.filter((item) =>
          wantsBottom ? item.type === "bottom" : item.type !== "bottom",
        );
      },
    });

    expect(result.outcome).toBe("found");
    expect(result.match).toEqual({
      id: "item-2",
      name: "Puffy green Jacket",
      type: "top",
    });
  });

  it("returns names only when nothing matches", () => {
    const result = findByName({
      entries: catalog,
      name: "red sequin cape",
      toOption: (item) => ({ name: item.name }),
    });

    expect(result.outcome).toBe("not_found");
    expect(result.match).toBeNull();
    expect(result.options).toEqual([
      { name: "Red Flower Shirt" },
      { name: "Puffy green Jacket" },
      { name: "Camo Pants" },
    ]);
  });
});
