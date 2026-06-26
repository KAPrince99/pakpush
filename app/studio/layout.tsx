import { StudioHeader } from "@/features/studio/components/studio-header";

export default function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 dark:bg-black">
      <StudioHeader />
      {children}
    </div>
  );
}
