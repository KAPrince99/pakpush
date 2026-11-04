import { LibraryView } from "@/features/library/components/library-view";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import { listLibraryItemsQuery } from "@/server/queries/library/list-library-items";

export default async function LibraryPage() {
  const initialPage = await listLibraryItemsQuery({
    limit: LIBRARY_PAGE_SIZE,
    offset: 0,
  });

  return <LibraryView initialPage={initialPage} />;
}
