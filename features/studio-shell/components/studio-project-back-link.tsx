import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { APP_ROUTES } from "@/features/auth/constants";

export function StudioProjectBackLink({ disabled }: { disabled: boolean }) {
  if (disabled) {
    return (
      <span
        aria-label="Back to All Tools"
        aria-disabled="true"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground"
      >
        <ArrowLeft
          aria-hidden="true"
          className="h-5 w-5"
          strokeWidth={1.75}
        />
      </span>
    );
  }

  return (
    <Link
      href={APP_ROUTES.apps}
      aria-label="Back to All Tools"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-hover"
    >
      <ArrowLeft
        aria-hidden="true"
        className="h-5 w-5"
        strokeWidth={1.75}
      />
    </Link>
  );
}
