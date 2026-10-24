import type { ReactNode } from "react";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";

type ImageReferenceStudioLayoutProps = {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
};

export function ImageReferenceStudioLayout({
  left,
  center,
  right,
}: ImageReferenceStudioLayoutProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ImageReferenceStudioToolbar />
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)_minmax(24rem,30rem)]">
        <aside
          aria-label="Items selected and uploaded"
          className="min-h-0 overflow-y-auto overscroll-y-contain border-b border-border lg:border-r lg:border-b-0"
        >
          {left}
        </aside>
        <main className="flex min-h-0 min-w-0 flex-col">{center}</main>
        <aside
          aria-label="Editor"
          className="flex min-h-0 flex-col border-t border-border bg-surface lg:border-t-0 lg:border-l"
        >
          {right}
        </aside>
      </div>
    </div>
  );
}
