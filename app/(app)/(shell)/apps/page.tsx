import { Suspense } from "react";
import { AppsPage } from "@/features/apps";
import { AppsSkeleton } from "@/features/apps/components/apps-skeleton";

export default function AppsRoutePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white outline-none [scrollbar-width:none] px-4 pb-8 pt-0 sm:px-6 sm:pb-10 lg:px-8 [&::-webkit-scrollbar]:hidden">
          <div className="mx-auto max-w-6xl">
            <AppsSkeleton />
          </div>
        </main>
      }
    >
      <AppsPage />
    </Suspense>
  );
}
