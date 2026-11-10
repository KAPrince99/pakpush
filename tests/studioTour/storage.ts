import { afterEach, describe, expect, it } from "vitest";
import { createTourStorage } from "@/features/studio-tour/storage";

const KEY = "pakstudios.test.tour.completed";

describe("createTourStorage", () => {
  afterEach(() => {
    window.localStorage.removeItem(KEY);
  });

  it("persists completion when forceShow is false", () => {
    const storage = createTourStorage({ key: KEY, forceShow: false });

    expect(storage.isCompleted()).toBe(false);

    storage.markCompleted();

    expect(window.localStorage.getItem(KEY)).toBe("1");
    expect(storage.isCompleted()).toBe(true);
  });

  it("never reports completed and never writes when forceShow is true", () => {
    const storage = createTourStorage({ key: KEY, forceShow: true });

    storage.markCompleted();

    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(storage.isCompleted()).toBe(false);
  });

  it("treats missing localStorage value as incomplete", () => {
    const storage = createTourStorage({ key: KEY, forceShow: false });

    expect(storage.isCompleted()).toBe(false);
  });
});
