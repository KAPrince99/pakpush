import { LibraryView } from "@/features/library/components/library-view";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import type { LibraryItemsPage } from "@/features/library/types";
import { logServerError } from "@/lib/errors";
import { listLibraryItemsForUser } from "@/services/library/list-library-items.service";
import { requireCurrentUser } from "@/services/users/user.service";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  let initialPage: LibraryItemsPage | undefined;

  try {
    const user = await requireCurrentUser();
    initialPage = await listLibraryItemsForUser(user.id, {
      limit: LIBRARY_PAGE_SIZE,
      offset: 0,
    });
  } catch (error) {
    logServerError(error, "LibraryPage");
  }

  return <LibraryView initialPage={initialPage} />;
}
