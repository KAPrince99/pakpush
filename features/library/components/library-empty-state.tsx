import Link from "next/link";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";

export function LibraryEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-hover px-6 py-16 text-center">
      <h2 className="text-base font-semibold text-foreground">
        No generations yet
      </h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
        Completed try-ons, portraits, and image references will appear here.
        Open an app to create your first one.
      </p>
      <Link href={APP_ROUTES.apps} className="mt-6">
        <Button>Go to Apps</Button>
      </Link>
    </div>
  );
}
