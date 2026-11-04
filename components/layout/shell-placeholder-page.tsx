export function ShellPlaceholderPage({ title }: { title: string }) {
  return (
    <main className="flex min-h-0 flex-1 items-center justify-center p-8">
      <p className="text-2xl font-semibold tracking-tight text-foreground">
        {title}
      </p>
    </main>
  );
}
