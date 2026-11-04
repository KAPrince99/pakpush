import { ToolSection } from "@/features/apps/components/tool-section";
import {
  CAREER_APPS,
  GENERATION_APPS,
  type ToolTab,
} from "@/features/apps/constants";
import { filterToolsByTab } from "@/features/apps/filter-tools";
import { cn } from "@/lib/utils";

function noArrival() {
  return undefined;
}

export function ToolResults({
  tab,
  query,
  arrivalClassFor = noArrival,
}: {
  tab: ToolTab;
  query: string;
  arrivalClassFor?: (id: string) => string | undefined;
}) {
  const generationApps = filterToolsByTab(GENERATION_APPS, query, tab);
  const careerApps = filterToolsByTab(CAREER_APPS, query, tab);
  const hasMatches = generationApps.length > 0 || careerApps.length > 0;

  return (
    <div className="space-y-10">
      {generationApps.length > 0 ? (
        <ToolSection
          title="Image Tools"
          titleClassName={arrivalClassFor("generation-title")}
          apps={generationApps}
          arrivalClassFor={arrivalClassFor}
        />
      ) : null}

      {careerApps.length > 0 ? (
        <ToolSection
          title="Career Tools"
          titleClassName={arrivalClassFor("career-title")}
          apps={careerApps}
          arrivalClassFor={arrivalClassFor}
        />
      ) : null}

      {hasMatches ? null : (
        <p className={cn("text-base text-foreground", arrivalClassFor("empty"))}>
          {tab === "video" && query.trim().length === 0
            ? "Video Tools are coming Soon"
            : "No tools match"}
        </p>
      )}
    </div>
  );
}
