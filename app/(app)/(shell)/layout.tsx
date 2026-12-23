import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import {
  AGENT_MODE_COOKIE,
  isAgentModeCookieValue,
} from "@/features/apps/agent-mode-persist";
import { AgentModeProvider } from "@/features/apps/components/agent-mode-provider";
import { requireCurrentUser } from "@/services/users/user.service";

export default async function ShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireCurrentUser();
  const cookieStore = await cookies();
  const initialAgentMode = isAgentModeCookieValue(
    cookieStore.get(AGENT_MODE_COOKIE)?.value,
  );

  return (
    <AgentModeProvider initial={initialAgentMode}>
      <AppShell sidebar>{children}</AppShell>
    </AgentModeProvider>
  );
}
