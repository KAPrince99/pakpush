import { LibraryView } from "@/features/library/components/library-view";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import { listLibraryItemsForUser } from "@/services/library/list-library-items.service";
import { requireCurrentUser } from "@/services/users/user.service";

export default async function LibraryPage() {
  const user = await requireCurrentUser();
  const initialPage = await listLibraryItemsForUser(user.id, {
    limit: LIBRARY_PAGE_SIZE,
    offset: 0,
  });

  return <LibraryView initialPage={initialPage} />;
}
