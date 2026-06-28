import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { APP_ROUTES } from "@/features/auth/constants";

export function StudioHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <Link
            href={APP_ROUTES.studio}
            className="cursor-pointer text-lg font-semibold tracking-tight"
          >
            PakStudios
          </Link>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Studio</p>
        </div>
        <UserButton />
      </div>
    </header>
  );
}
