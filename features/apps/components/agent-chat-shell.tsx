"use client";

import { useCallback, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type ChatMessage = {
  id: string;
  text: string;
};

export function AgentChatShell() {
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const send = useCallback(() => {
    const text = draft.trim();
    if (!text) {
      return;
    }

    setMessages((current) => [
      ...current,
      { id: `${current.length + 1}-${Date.now()}`, text },
    ]);
    setDraft("");
  }, [draft]);

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col px-4 py-4 sm:px-6 lg:px-8">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex h-full min-h-[16rem] flex-col items-start justify-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Agent
            </h1>
            <p className="max-w-xl text-sm leading-6 text-muted">
              Ask for a look, caption, or draft. The assistant comes next. You
              still approve every post in the Buffer sheet.
            </p>
          </div>
        ) : (
          <ul className="space-y-3 py-2" aria-live="polite">
            {messages.map((message) => (
              <li
                key={message.id}
                className="ml-auto max-w-[85%] border border-border bg-hover/50 px-3 py-2 text-sm text-foreground"
              >
                {message.text}
              </li>
            ))}
          </ul>
        )}
      </div>

      <form
        className="mt-4 flex flex-col gap-2 border-t border-border pt-4"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Message
        </label>
        <Textarea
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          placeholder="Dress Amani in the linen shirt"
          rows={3}
          className="min-h-[4.5rem] resize-none"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Messages stay on this page for now.
          </p>
          <Button type="submit" disabled={!draft.trim()}>
            Send
          </Button>
        </div>
      </form>
    </div>
  );
}
