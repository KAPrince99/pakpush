import { type NextRequest } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { toSafeError } from "@/lib/errors";
import { agentConversationIdSchema } from "@/schemas/agent/agent-conversation.schema";
import { createAgentActor } from "@/services/actors";
import { continueAgentChatForActor } from "@/services/agent/continue-agent-chat.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 120;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const conversationId = agentConversationIdSchema.parse(id);
    const actor = createAgentActor(user.id);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const write = (event: unknown) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };

        try {
          const data = await continueAgentChatForActor(
            actor,
            conversationId,
            write,
          );
          write({ type: "done", data });
        } catch (error) {
          const safe = toSafeError(error);
          write({
            type: "error",
            error: { message: safe.message, code: safe.code },
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    return jsonRouteError(error, "agent.chat.continue");
  }
}
