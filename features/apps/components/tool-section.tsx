import { AppCard } from "@/features/apps/components/app-card";
import type { AppShowcaseCard } from "@/features/apps/showcase";
import { cn } from "@/lib/utils";

export function ToolSection({
  title,
  titleClassName,
  cards,
  arrivalClassFor,
}: {
  title: string;
  titleClassName?: string;
  cards: readonly AppShowcaseCard[];
  arrivalClassFor: (id: string) => string | undefined;
}) {
  return (
    <section className="space-y-5">
      <h2
        className={cn(
          "font-display text-lg font-bold uppercase leading-tight tracking-[0.12em] text-foreground sm:text-xl sm:tracking-[0.14em] md:text-2xl lg:text-2xl lg:tracking-[0.16em]",
          titleClassName,
        )}
      >
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {cards.map((card) => {
          const layout = card.layout ?? "inset";
          const spanClass =
            layout === "on-model-wide"
              ? "sm:col-span-2 lg:col-span-6"
              : layout === "on-model-stack" ||
                  layout === "on-model-dress" ||
                  layout === "image-reference"
                ? "lg:col-span-3"
                : "lg:col-span-2";

          return (
            <div
              key={card.id}
              className={cn(arrivalClassFor(card.id), spanClass)}
            >
              <AppCard card={card} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
