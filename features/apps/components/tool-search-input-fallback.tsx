import { Input } from "@/components/ui/input";

export function ToolSearchInputFallback() {
  return (
    <div className="mx-auto min-w-0 max-w-xl flex-1 lg:mx-0 lg:max-w-lg">
      <Input
        type="search"
        placeholder="Search tools"
        aria-label="Search tools"
        className="h-10 bg-surface"
        disabled
      />
    </div>
  );
}
