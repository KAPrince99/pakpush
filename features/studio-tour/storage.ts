export type TourDismissStatus = "skipped" | "completed";

export type TourStorage = {
  isDismissed: () => boolean;
  dismiss: (status: TourDismissStatus) => void;
};

/** @deprecated Prefer server-backed useStudioTourPersistence. Kept for tests / migration. */
export function createTourStorage({ key }: { key: string }): TourStorage {
  function isDismissed() {
    if (typeof window === "undefined") {
      return true;
    }

    return window.localStorage.getItem(key) === "1";
  }

  function dismiss(_status: TourDismissStatus) {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(key, "1");
  }

  return { isDismissed, dismiss };
}

export function readLegacyTourDismissed(key: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return window.localStorage.getItem(key) === "1";
}

export function writeLegacyTourDismissed(key: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(key, "1");
}

export function clearLegacyTourDismissed(key: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(key);
}
