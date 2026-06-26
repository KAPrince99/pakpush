import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { APP_ROUTES } from "@/features/auth/constants";

export default function StudioPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href={APP_ROUTES.studio}
            className="text-lg font-semibold tracking-tight"
          >
            PakStudios
          </Link>
          <UserButton />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-12">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Studio</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Your virtual try-on workspace. Upload a model and select a product to
            get started.
          </p>
        </div>
      </main>
    </div>
  );
}
