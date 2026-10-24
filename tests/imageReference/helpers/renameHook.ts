import { vi } from "vitest";

export const updateProjectNameMutate = vi.fn();

export function useMockUpdateProjectName() {
  return {
    mutate: updateProjectNameMutate,
    isPending: false,
    error: null,
  };
}
