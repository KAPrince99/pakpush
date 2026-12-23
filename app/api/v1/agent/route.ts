import { type NextRequest } from "next/server";
import { jsonRouteError } from "@/lib/api/route-error";
import { AppError, toSafeError } from "@/lib/errors";
import { agentChatInputSchema } from "@/schemas/agent/agent-chat.schema";
import { createAgentActor } from "@/services/actors";
import { sendAgentChatForActor } from "@/services/agent/send-agent-chat.service";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw AppError.validation("Request body must be valid JSON.");
    }

    const input = agentChatInputSchema.parse(body);
    const actor = createAgentActor(user.id);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const write = (event: unknown) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };

        try {
          const data = await sendAgentChatForActor(actor, input, write);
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
    return jsonRouteError(error, "agent.chat");
  }
}
