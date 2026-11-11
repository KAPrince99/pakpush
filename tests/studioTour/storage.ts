import { afterEach, describe, expect, it } from "vitest";
import { createTourStorage } from "@/features/studio-tour/storage";

const KEY = "pakstudios.test.tour.completed";

describe("createTourStorage", () => {
  afterEach(() => {
    window.localStorage.removeItem(KEY);
  });

  it("persists dismissal", () => {
    const storage = createTourStorage({ key: KEY });

    expect(storage.isDismissed()).toBe(false);

    storage.dismiss("skipped");

    expect(window.localStorage.getItem(KEY)).toBe("1");
    expect(storage.isDismissed()).toBe(true);
  });

  it("treats missing localStorage value as not dismissed", () => {
    const storage = createTourStorage({ key: KEY });

    expect(storage.isDismissed()).toBe(false);
  });
});
