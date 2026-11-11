import type { QueryClient } from "@tanstack/react-query";
import { usageKeys } from "@/lib/query/keys";

/** Refresh header + Usage page credit summary after reserve/settle/release. */
export function invalidateUsageSummary(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: usageKeys.all });
}
