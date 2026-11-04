import { AppCard } from "@/features/apps/components/app-card";
import type { AppCatalogItem } from "@/features/apps/constants";
import { cn } from "@/lib/utils";

export function ToolSection({
  title,
  titleClassName,
  apps,
  arrivalClassFor,
}: {
  title: string;
  titleClassName?: string;
  apps: readonly AppCatalogItem[];
  arrivalClassFor: (id: string) => string | undefined;
}) {
  return (
    <section className="space-y-5">
      <h2
        className={cn(
          "font-display text-sm font-bold uppercase leading-tight tracking-[0.12em] text-foreground sm:text-base sm:tracking-[0.14em] md:text-lg lg:text-xl lg:tracking-[0.16em]",
          titleClassName,
        )}
      >
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {apps.map((app) => (
          <div key={app.id} className={arrivalClassFor(app.id)}>
            <AppCard app={app} />
          </div>
        ))}
      </div>
    </section>
  );
}
