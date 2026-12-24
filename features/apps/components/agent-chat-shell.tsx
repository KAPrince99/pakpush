"use client";

import { useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AgentChatList } from "@/features/apps/components/agent-chat-list";
import { AgentJobFailedDialog } from "@/features/apps/components/agent-job-failed-dialog";
import { AgentReplyBubble } from "@/features/apps/components/agent-reply-bubble";
import { AgentReplyMarkdown } from "@/features/apps/components/agent-reply-markdown";
import { useAgentChat } from "@/hooks/apps/use-agent-chat";
import { imageUrlsFromPrepareContentDraft } from "@/features/drafts/lib/draft-image-urls";
import { bufferKeys } from "@/lib/query/keys";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

const BufferPostSheet = dynamic(
  () =>
    import("@/features/buffer/components/buffer-post-sheet").then(
      (mod) => mod.BufferPostSheet,
    ),
  { ssr: false },
);

export function AgentChatShell() {
  const inputId = useId();
  const queryClient = useQueryClient();
  const {
    messages,
    pending,
    loading,
    error,
    activityText,
    jobFailed,
    jobFailureReason,
    jobId,
    draft: conversationDraft,
    sendMessage,
  } = useAgentChat();
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [openDraft, setOpenDraft] = useState<PrepareContentDraft | null>(null);
  const [closedDraftId, setClosedDraftId] = useState<string | null>(null);
  const [chatsOpen, setChatsOpen] = useState(false);
  const [dismissedFailureJobId, setDismissedFailureJobId] = useState<
    string | null
  >(null);
  const showFailurePopup =
    jobFailed && Boolean(jobFailureReason) && dismissedFailureJobId !== jobId;
  const sheetDraft =
    openDraft ??
    (conversationDraft &&
    activityText === "Completed" &&
    closedDraftId !== conversationDraft.id
      ? conversationDraft
      : null);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || pending || loading) {
      return;
    }

    setDraft("");
    const nextDraft = await sendMessage(text);
    if (nextDraft) {
      setOpenDraft(nextDraft);
      setClosedDraftId(null);
      await queryClient.invalidateQueries({
        queryKey: bufferKeys.prepareContentDrafts(),
      });
    }
  }, [draft, loading, pending, queryClient, sendMessage]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const maxHeight = 160;
    textarea.style.height = "auto";
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight);
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY =
      textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [draft]);

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col px-4 py-4 sm:px-6 lg:px-8">
      <div className="mb-3 flex items-center justify-between lg:hidden">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setChatsOpen((open) => !open)}
        >
          Chats
        </Button>
      </div>

      {chatsOpen ? (
        <div className="mb-4 border border-border p-3 lg:hidden">
          <AgentChatList onNavigate={() => setChatsOpen(false)} />
        </div>
      ) : null}

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto">
        {loading && messages.length === 0 ? (
          <p className="py-8 text-sm text-muted">Loading chat…</p>
        ) : messages.length === 0 ? (
          <div className="flex h-full min-h-[16rem] flex-col items-start justify-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Agent
            </h1>
            <p className="max-w-xl text-sm leading-6 text-muted">
              Ask for a look, caption, or draft. You still approve every post in
              the Buffer sheet.
            </p>
          </div>
        ) : (
          <ul className="space-y-5 py-2" aria-live="polite">
            {messages.map((message) =>
              message.role === "user" ? (
                <li
                  key={message.id}
                  className="ml-auto w-fit max-w-[85%] border border-border bg-hover/50 px-3 py-2 text-base font-medium text-foreground"
                >
                  {message.content}
                </li>
              ) : (
                <li key={message.id} className="w-full">
                  <AgentReplyMarkdown content={message.content} />
                </li>
              ),
            )}
          </ul>
        )}
        {pending ? <AgentReplyBubble /> : null}
        {activityText && messages.length > 0 ? (
          <p className="py-2 text-sm text-muted" aria-live="polite">
            {activityText}
          </p>
        ) : null}
      </div>

      <form
        className="mt-4 flex flex-col gap-2 border-t border-border pt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Message
        </label>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface py-1.5 pr-2 pl-1 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <Textarea
            ref={textareaRef}
            id={inputId}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            placeholder="Dress Amani in the linen shirt"
            rows={1}
            className="scrollbar-none min-h-9 max-h-40 flex-1 resize-none overflow-hidden border-0 bg-transparent py-1.5 shadow-none focus:border-transparent focus:ring-0"
            disabled={pending || loading}
          />
          <Button
            type="submit"
            size="sm"
            className="shrink-0"
            disabled={!draft.trim() || pending || loading}
          >
            Send
          </Button>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>

      {sheetDraft ? (
        <BufferPostSheet
          key={sheetDraft.id}
          imageUrls={imageUrlsFromPrepareContentDraft(sheetDraft)}
          initialDraft={sheetDraft}
          onClose={() => {
            setOpenDraft(null);
            setClosedDraftId(sheetDraft.id);
          }}
        />
      ) : null}

      {showFailurePopup && jobFailureReason ? (
        <AgentJobFailedDialog
          reason={jobFailureReason}
          onClose={() => setDismissedFailureJobId(jobId)}
        />
      ) : null}
    </div>
  );
}
