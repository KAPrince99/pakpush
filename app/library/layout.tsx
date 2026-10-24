import { AppHeader } from "@/components/layout/app-header";
import { AUTH_ROUTES } from "@/features/auth/constants";
import { AppError, logServerError } from "@/lib/errors";
import { requireCurrentUser } from "@/services/users/user.service";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LibraryLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  try {
    await requireCurrentUser();
  } catch (error) {
    if (error instanceof AppError && error.code === "UNAUTHORIZED") {
      redirect(AUTH_ROUTES.signIn);
    }

    logServerError(error, "LibraryLayout");
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-hover">
      <AppHeader />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
