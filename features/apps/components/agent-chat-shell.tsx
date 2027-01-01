"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MessageSquarePlus, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AgentJobFailedDialog } from "@/features/apps/components/agent-job-failed-dialog";
import { AgentReplyBubble } from "@/features/apps/components/agent-reply-bubble";
import { AgentReplyMarkdown } from "@/features/apps/components/agent-reply-markdown";
import { AgentTaskCardList } from "@/features/apps/components/agent-task-card";
import {
  displayedAssistantReply,
  withGenerationStatusCard,
} from "@/features/apps/lib/agent-task-cards";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { useAgentChat } from "@/hooks/apps/use-agent-chat";
import { fetchAgentCaptionSheet } from "@/hooks/apps/agent-chat-request";
import { imageUrlsFromPrepareContentDraft } from "@/features/drafts/lib/draft-image-urls";
import {
  agentCaptionDraftFromSheetResponse,
  agentCaptionSheetFromToolOutput,
  type AgentCaptionSheet,
} from "@/lib/agent/caption-sheet";
import { AppError } from "@/lib/errors";
import { bufferKeys } from "@/lib/query/keys";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

const BufferPostSheet = dynamic(
  () =>
    import("@/features/buffer/components/buffer-post-sheet").then(
      (mod) => mod.BufferPostSheet,
    ),
  { ssr: false },
);

const PUSH_PROMPTS = [
  "Dress this product on a model",
  "Write a caption",
  "Prepare a post draft",
] as const;

export function AgentChatShell({ onClose }: { onClose: () => void }) {
  const inputId = useId();
  const queryClient = useQueryClient();
  const startNewChat = useAgentChatStore((state) => state.startNewChat);
  const {
    conversationId,
    messages,
    pending,
    loading,
    error,
    activityText,
    jobFailed,
    jobFailureReason,
    jobId,
    jobStatus,
    lookGone,
    draft: conversationDraft,
    sendMessage,
  } = useAgentChat();
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [openDraft, setOpenDraft] = useState<PrepareContentDraft | null>(null);
  const [closedDraftId, setClosedDraftId] = useState<string | null>(null);
  const [agentSheet, setAgentSheet] = useState<
    | (AgentCaptionSheet & {
        toolId: string;
        draft: PrepareContentDraft | null;
      })
    | null
  >(null);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [dismissedFailureJobId, setDismissedFailureJobId] = useState<
    string | null
  >(null);
  const loadedDraftIdByConversation = useRef(new Map<string, string | null>());
  const showFailurePopup =
    jobFailed && Boolean(jobFailureReason) && dismissedFailureJobId !== jobId;
  const hasRunningUpdate = messages.some((message) =>
    message.parts.some(
      (part) => part.type === "tool" && part.status === "running",
    ),
  );
  const showReplyingDots = pending && !hasRunningUpdate;

  if (
    conversationId &&
    !loading &&
    !loadedDraftIdByConversation.current.has(conversationId)
  ) {
    loadedDraftIdByConversation.current.set(
      conversationId,
      conversationDraft?.id ?? null,
    );
  }

  const draftAlreadyOnLoad =
    Boolean(conversationId) &&
    loadedDraftIdByConversation.current.get(conversationId ?? "") ===
      conversationDraft?.id;
  const sheetDraft =
    openDraft ??
    (conversationDraft &&
    activityText === "Completed" &&
    closedDraftId !== conversationDraft.id &&
    !draftAlreadyOnLoad
      ? conversationDraft
      : null);

  const previousConversationId = useRef(conversationId);
  useEffect(() => {
    const previous = previousConversationId.current;
    previousConversationId.current = conversationId;
    if (previous && previous !== conversationId) {
      setOpenDraft(null);
      setClosedDraftId(null);
      setAgentSheet(null);
      setSheetError(null);
    }
  }, [conversationId]);

  const submitText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || pending || loading) {
        return;
      }

      setDraft("");
      setSheetError(null);
      const nextDraft = await sendMessage(trimmed);
      if (nextDraft) {
        setOpenDraft(nextDraft);
        setClosedDraftId(null);
        await queryClient.invalidateQueries({
          queryKey: bufferKeys.prepareContentDrafts(),
        });
      }
    },
    [loading, pending, queryClient, sendMessage],
  );

  const openPostSheet = useCallback(
    async (toolId: string) => {
      if (!conversationId) {
        return;
      }

      setSheetError(null);
      try {
        const data = await fetchAgentCaptionSheet(conversationId, toolId);
        const sheet = agentCaptionSheetFromToolOutput(data);
        if (!sheet) {
          throw new AppError("That caption is not ready for the post sheet.");
        }
        setOpenDraft(null);
        setAgentSheet({
          ...sheet,
          toolId,
          draft: agentCaptionDraftFromSheetResponse(data),
        });
      } catch (error) {
        setSheetError(
          error instanceof AppError
            ? error.message
            : "The post sheet could not be opened.",
        );
      }
    },
    [conversationId],
  );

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
    <div className="flex h-full min-h-0 w-full flex-col border border-border bg-[var(--push-panel)]">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <h1 className="text-base font-semibold tracking-tight text-foreground">
          Push
        </h1>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="hover:bg-background"
            onClick={() => {
              startNewChat();
            }}
          >
            <MessageSquarePlus className="size-4" strokeWidth={1.75} />
            New chat
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="hover:bg-background"
            aria-label="Close Push"
            onClick={onClose}
          >
            <X className="size-4" strokeWidth={1.75} />
          </Button>
        </div>
      </div>

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3">
        {loading && messages.length === 0 ? (
          <p className="py-8 text-sm text-muted">Loading chat…</p>
        ) : messages.length === 0 ? (
          <div className="flex h-full min-h-[12rem] flex-col items-start justify-center gap-3 py-4">
            <p className="text-sm leading-6 text-muted">
              Ask for a look, caption, or draft. You still approve every post in
              the Buffer sheet.
            </p>
            <div className="flex w-full flex-col gap-2">
              {PUSH_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="border border-border bg-surface px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-background"
                  onClick={() => {
                    void submitText(prompt);
                  }}
                  disabled={pending || loading}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="space-y-5 py-3" aria-live="polite">
            {messages.map((message) => {
              return message.role === "user" ? (
                <li
                  key={message.id}
                  className="ml-auto w-fit max-w-[85%] border border-border bg-surface px-3 py-2 text-base font-medium text-foreground"
                >
                  {message.content}
                </li>
              ) : (
                <li key={message.id} className="w-full">
                  {(() => {
                    const cards = message.parts
                      .filter(
                        (part): part is AgentToolPart => part.type === "tool",
                      )
                      .map((card) => {
                        if (card.name !== "get_generation_status") {
                          return card;
                        }
                        const cardJobId =
                          card.output &&
                          typeof card.output === "object" &&
                          "jobId" in card.output &&
                          typeof card.output.jobId === "string"
                            ? card.output.jobId
                            : card.input &&
                                typeof card.input === "object" &&
                                "jobId" in card.input &&
                                typeof card.input.jobId === "string"
                              ? card.input.jobId
                              : null;
                        if (cardJobId && jobId && cardJobId !== jobId) {
                          return card;
                        }
                        return (
                          withGenerationStatusCard(
                            [card],
                            lookGone ? "failed" : jobStatus,
                          )[0] ?? card
                        );
                      });
                    const checking = cards.find(
                      (card) => card.name === "get_generation_status",
                    );
                    const lookJobStatus =
                      checking?.status === "ok"
                        ? "completed"
                        : checking?.status === "error"
                          ? "failed"
                          : checking
                            ? "processing"
                            : jobStatus;
                    const reply = displayedAssistantReply(message, {
                      jobStatus: lookJobStatus,
                    });
                    return (
                      <>
                        <AgentTaskCardList
                          onOpenPostSheet={(toolId) => {
                            void openPostSheet(toolId);
                          }}
                          cards={cards}
                        />
                        {reply ? (
                          <AgentReplyMarkdown content={reply} />
                        ) : null}
                      </>
                    );
                  })()}
                </li>
              );
            })}
            {jobStatus === "pending" || jobStatus === "processing"
              ? (() => {
                  const hasChecking = messages.some((message) =>
                    message.parts.some(
                      (part) =>
                        part.type === "tool" &&
                        part.name === "get_generation_status",
                    ),
                  );
                  return hasChecking ? null : (
                    <li className="w-full">
                      <AgentTaskCardList
                        cards={withGenerationStatusCard([], jobStatus)}
                      />
                    </li>
                  );
                })()
              : null}
            {showReplyingDots ? (
              <li className="w-full">
                <AgentReplyBubble />
              </li>
            ) : null}
          </ul>
        )}
      </div>

      <form
        className="flex flex-col gap-2 border-t border-border px-3 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submitText(draft);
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
                void submitText(draft);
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
        {sheetError ? <p className="text-sm text-red-600">{sheetError}</p> : null}
      </form>

      {agentSheet && conversationId ? (
        <BufferPostSheet
          key={`${agentSheet.toolId}:${agentSheet.draft?.id ?? "open"}:${agentSheet.caption}`}
          imageUrls={
            agentSheet.draft
              ? imageUrlsFromPrepareContentDraft(agentSheet.draft)
              : [agentSheet.imageUrl]
          }
          initialDraft={agentSheet.draft}
          initialCaption={agentSheet.draft ? "" : agentSheet.caption}
          captionSheet={{
            conversationId,
            toolId: agentSheet.toolId,
          }}
          onClose={() => {
            setAgentSheet(null);
          }}
        />
      ) : sheetDraft ? (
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
