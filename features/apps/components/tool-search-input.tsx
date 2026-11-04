"use client";

import { Input } from "@/components/ui/input";
import { useToolSearch } from "@/hooks/apps/use-tool-search";

export function ToolSearchInput() {
  const { query, changeQuery, clearQuery, submitQuery } = useToolSearch();

  return (
    <div className="mx-auto min-w-0 max-w-xl flex-1 lg:mx-0 lg:max-w-lg">
      <label htmlFor="app-tool-search" className="sr-only">
        Search tools
      </label>
      <Input
        id="app-tool-search"
        type="search"
        value={query}
        placeholder="Search tools"
        className="h-10 bg-surface"
        onChange={(event) => changeQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            clearQuery();
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            submitQuery();
          }
        }}
      />
    </div>
  );
}
