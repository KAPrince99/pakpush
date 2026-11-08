import { ToolSection } from "@/features/apps/components/tool-section";
import type { ToolTab } from "@/features/apps/constants";
import { filterShowcaseSections } from "@/features/apps/filter-tools";
import { APP_SHOWCASE_SECTIONS } from "@/features/apps/showcase";
import { cn } from "@/lib/utils";

function noArrival() {
  return undefined;
}

export function ToolResults({
  tab = "all",
  arrivalClassFor = noArrival,
}: {
  tab?: ToolTab;
  arrivalClassFor?: (id: string) => string | undefined;
}) {
  const sections = filterShowcaseSections(APP_SHOWCASE_SECTIONS, tab);
  const hasMatches = sections.length > 0;

  return (
    <div className="space-y-10">
      {sections.map((section) => (
        <ToolSection
          key={section.id}
          title={section.title}
          titleClassName={arrivalClassFor(`${section.id}-title`)}
          cards={section.cards}
          arrivalClassFor={arrivalClassFor}
        />
      ))}

      {hasMatches ? null : (
        <p className={cn("text-base text-foreground", arrivalClassFor("empty"))}>
          No tools match
        </p>
      )}
    </div>
  );
}
