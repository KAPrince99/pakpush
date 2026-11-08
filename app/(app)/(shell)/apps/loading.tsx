import { AppsSkeleton } from "@/features/apps/components/apps-skeleton";

export default function AppsLoading() {
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white [scrollbar-width:none] px-4 pb-8 pt-0 sm:px-6 sm:pb-10 lg:px-8 [&::-webkit-scrollbar]:hidden">
      <div className="mx-auto max-w-6xl">
        <AppsSkeleton />
      </div>
    </div>
  );
}
