import { LibraryDetailShell } from "@/features/library/components/detail/library-detail-shell";
import { LibraryDetailSkeleton } from "@/features/library/components/detail/library-detail-skeleton";

export default function LibraryItemLoading() {
  return (
    <LibraryDetailShell>
      <LibraryDetailSkeleton />
    </LibraryDetailShell>
  );
}
