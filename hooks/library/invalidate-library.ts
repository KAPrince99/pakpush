import type { QueryClient } from "@tanstack/react-query";
import { bufferKeys, libraryKeys } from "@/lib/query/keys";

export function invalidateLibrary(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
  void queryClient.invalidateQueries({ queryKey: bufferKeys.studioImages() });
}
