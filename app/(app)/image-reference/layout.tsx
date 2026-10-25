import { AppHeader } from "@/components/layout/app-header";
import { syncCurrentUser } from "@/services/users/user.service";

export default async function ImageReferenceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await syncCurrentUser();

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <AppHeader />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
