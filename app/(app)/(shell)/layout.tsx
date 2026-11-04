import { AppShell } from "@/components/layout/app-shell";
import { syncCurrentUser } from "@/services/users/user.service";

export default async function ShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await syncCurrentUser();

  return (
    <AppShell sidebar>
      {children}
    </AppShell>
  );
}
