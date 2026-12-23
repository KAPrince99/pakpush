import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import {
  AGENT_CHAT_COOKIE,
  isAgentChatCookieValue,
} from "@/features/apps/agent-chat-persist";
import {
  AGENT_MODE_COOKIE,
  isAgentModeCookieValue,
} from "@/features/apps/agent-mode-persist";
import { AgentChatStoreHydrator } from "@/features/apps/components/agent-chat-store-hydrator";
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
  const chatCookie = cookieStore.get(AGENT_CHAT_COOKIE)?.value;
  const initialConversationId =
    chatCookie && isAgentChatCookieValue(chatCookie) ? chatCookie : null;

  return (
    <AgentModeProvider initial={initialAgentMode}>
      <AgentChatStoreHydrator initialConversationId={initialConversationId}>
        <AppShell sidebar>{children}</AppShell>
      </AgentChatStoreHydrator>
    </AgentModeProvider>
  );
}
