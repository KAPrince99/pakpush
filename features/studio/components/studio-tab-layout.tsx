import type { ReactNode } from "react";

type StudioTabLayoutProps = {
  main: ReactNode;
  sidebar: ReactNode;
};

export function StudioTabLayout({ main, sidebar }: StudioTabLayoutProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start lg:py-8">
      <div className="min-h-[360px] flex-1">{main}</div>
      <aside
        aria-label="Selection panel"
        className="w-full shrink-0 lg:w-[300px] xl:w-[340px]"
      >
        {sidebar}
      </aside>
    </div>
  );
}
