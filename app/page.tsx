import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold tracking-tight">
            Pak Studios
          </span>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/sign-in"
              className="text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-24">
        <div className="max-w-2xl space-y-6">
          <p className="text-sm font-medium uppercase tracking-wider text-zinc-500">
            Virtual try-on platform
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
            Campaign-quality fashion photos, generated instantly
          </h1>
          <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            AI-powered virtual try-on for brands. Upload a model, select a
            product, and generate realistic marketing visuals without a
            photoshoot.
          </p>
        </div>
      </main>
    </div>
  );
}
