import { AppShell } from "@/components/layout/app-shell";
import { requireCurrentUser } from "@/services/users/user.service";

export default async function StudioShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireCurrentUser();

  return <AppShell>{children}</AppShell>;
}
