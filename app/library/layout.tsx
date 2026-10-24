import { AppHeader } from "@/components/layout/app-header";
import { requireCurrentUser } from "@/services/users/user.service";

export default async function LibraryLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireCurrentUser();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-hover">
      <AppHeader />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
