import { AppCard } from "@/features/apps/components/app-card";
import { AppsSidebar } from "@/features/apps/components/apps-sidebar";
import { CAREER_APPS, GENERATION_APPS } from "@/features/apps/constants";

export function AppsPage() {
  return (
    <div className="flex min-h-0 flex-1 bg-white dark:bg-black">
      <AppsSidebar />

      <main className="min-w-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
              All tools
            </h1>
            <p className="text-base text-zinc-600 dark:text-zinc-400">
              Pick a tool to get started.
            </p>
          </div>

          <section className="space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--landing-accent)]">
              Generation tools
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {GENERATION_APPS.map((app) => (
                <AppCard key={app.id} app={app} variant="tool" />
              ))}
            </div>
          </section>

          <section className="space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--landing-accent)]">
              Career tools
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {CAREER_APPS.map((app) => (
                <AppCard key={app.id} app={app} variant="tool" />
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
