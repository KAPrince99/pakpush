"use client";

import posthog from "posthog-js";
import { useEffect, useMemo, useState } from "react";
import { arrivalClass } from "@/features/apps/arrival";
import { MediaPostsAccountSwitcher } from "@/features/media-posts/components/media-posts-account-switcher";
import { MediaPostsDeleteConfirm } from "@/features/media-posts/components/media-posts-delete-confirm";
import { MediaPostsDetailDialog } from "@/features/media-posts/components/media-posts-detail-dialog";
import { MediaPostsEmptyState } from "@/features/media-posts/components/media-posts-empty-state";
import {
  MediaPostsGrid,
  MediaPostsGridSkeleton,
} from "@/features/media-posts/components/media-posts-grid";
import { MediaPostsProfileHeader } from "@/features/media-posts/components/media-posts-profile-header";
import { MediaPostsSelectionToolbar } from "@/features/media-posts/components/media-posts-selection-toolbar";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useBufferConnection } from "@/hooks/buffer/use-buffer-connection";
import { useDeleteMediaPosts } from "@/hooks/buffer/use-media-posts-delete";
import { useSucceededBufferPublishes } from "@/hooks/buffer/use-succeeded-buffer-publishes";
import { cn } from "@/lib/utils";
import type { BufferChannel } from "@/schemas/buffer/buffer.schema";
import type { SucceededBufferPublish } from "@/types/buffer-publish-history";

const EMPTY_CHANNELS: BufferChannel[] = [];
const EMPTY_POSTS: SucceededBufferPublish[] = [];

export function MediaPostsView() {
  const connection = useBufferConnection();
  const connected = Boolean(connection.data?.connected);
  const channelsQuery = useBufferChannels(connected);
  const deleteMutation = useDeleteMediaPosts();

  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [detailPost, setDetailPost] = useState<SucceededBufferPublish | null>(
    null,
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pendingDelete, setPendingDelete] = useState<SucceededBufferPublish[]>(
    [],
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const postsQuery = useSucceededBufferPublishes(
    activeChannelId,
    connected && Boolean(activeChannelId),
  );

  const channels = channelsQuery.data ?? EMPTY_CHANNELS;
  const items = postsQuery.data?.items ?? EMPTY_POSTS;

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.has(item.attemptId)),
    [items, selectedIds],
  );
  const activeChannel = useMemo(
    () => channels.find((channel) => channel.id === activeChannelId) ?? null,
    [activeChannelId, channels],
  );

  const selectionActive = selectedItems.length > 0;
  const allVisibleSelected =
    items.length > 0 && selectedItems.length === items.length;

  const connectionSettled = connection.isSuccess || connection.isError;
  const channelsSettled =
    !connected || channelsQuery.isSuccess || channelsQuery.isError;
  const accountsLoading = !connectionSettled || (connected && !channelsSettled);
  const postsSettled =
    !activeChannelId || postsQuery.isSuccess || postsQuery.isError;
  const postsLoading = Boolean(activeChannelId) && !postsSettled;
  const waitingForChannel =
    connected && channels.length > 0 && !activeChannelId;
  const pageLoading =
    accountsLoading ||
    waitingForChannel ||
    (connected && channels.length > 0 && postsLoading);
  const showConnectOnly = !accountsLoading && !connected;

  useEffect(() => {
    if (channels.length === 0) {
      setActiveChannelId(null);
      return;
    }
    setActiveChannelId((current) => {
      if (current && channels.some((channel) => channel.id === current)) {
        return current;
      }
      return channels[0]!.id;
    });
  }, [channels]);

  useEffect(() => {
    setSelectedIds(new Set());
    setPendingDelete([]);
    setDeleteError(null);
    setDetailPost(null);
  }, [activeChannelId]);

  function refreshAccounts() {
    void connection.refetch();
    void channelsQuery.refresh().catch(() => {
      // Empty / error states already surface channelsQuery.isError.
    });
  }

  function toggleSelect(post: SucceededBufferPublish) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(post.attemptId)) {
        next.delete(post.attemptId);
      } else {
        next.add(post.attemptId);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
    setPendingDelete([]);
    setDeleteError(null);
  }

  function toggleSelectAll() {
    if (allVisibleSelected) {
      clearSelection();
      return;
    }
    setSelectedIds(new Set(items.map((item) => item.attemptId)));
  }

  function requestDelete(posts: SucceededBufferPublish[]) {
    if (posts.length === 0) {
      return;
    }
    setDeleteError(null);
    setPendingDelete(posts);
    setDetailPost(null);
  }

  function confirmDelete(posts: SucceededBufferPublish[]) {
    setDeleteError(null);
    const attemptIds = new Set(posts.map((post) => post.attemptId));

    deleteMutation.mutate(posts, {
      onSuccess: (data) => {
        if (data.deleted.length > 0) {
          posthog.capture("media_posts_deleted", {
            deleted_count: data.deleted.length,
            failed_count: data.failedCount,
          });
        }
        setSelectedIds((current) => {
          const next = new Set(current);
          for (const attemptId of data.deleted) {
            next.delete(attemptId);
          }
          return next;
        });
        if (data.failedCount === 0) {
          setPendingDelete([]);
          return;
        }
        setDeleteError(
          `Deleted some posts, but ${data.failedCount} could not be removed.`,
        );
        setPendingDelete(
          posts.filter((post) => !data.deleted.includes(post.attemptId)),
        );
      },
      onError: (error) => {
        setDeleteError(
          error instanceof Error
            ? error.message
            : "Unable to delete those posts.",
        );
        setPendingDelete(posts);
      },
    });

    setPendingDelete([]);
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const attemptId of attemptIds) {
        next.delete(attemptId);
      }
      return next;
    });
    setDetailPost((current) =>
      current && attemptIds.has(current.attemptId) ? null : current,
    );
  }

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        {!showConnectOnly ? (
          <div className={arrivalClass(1)}>
            <MediaPostsAccountSwitcher
              channels={channels}
              activeChannelId={activeChannelId}
              pending={accountsLoading}
              failed={!accountsLoading && channelsQuery.isError}
              needsBufferConnect={false}
              onSelect={setActiveChannelId}
              onRefresh={refreshAccounts}
            />
          </div>
        ) : null}

        {!showConnectOnly ? (
          <div className={`mt-8 ${arrivalClass(2)}`}>
            {accountsLoading ? (
              <MediaPostsProfileHeader
                channel={null}
                postsCount={0}
                postsPending
              />
            ) : connected && channels.length > 0 ? (
              <MediaPostsProfileHeader
                channel={activeChannel}
                postsCount={postsQuery.data?.totalCount ?? 0}
                postsPending={postsLoading}
              />
            ) : null}
          </div>
        ) : null}

        {selectionActive ? (
          <div className={`mt-6 ${arrivalClass(3)}`}>
            <MediaPostsSelectionToolbar
              selectedCount={selectedItems.length}
              allVisibleSelected={allVisibleSelected}
              disabled={deleteMutation.isPending}
              onToggleSelectAll={toggleSelectAll}
              onClear={clearSelection}
              onDelete={() => requestDelete(selectedItems)}
            />
          </div>
        ) : null}

        <div
          className={cn(
            arrivalClass(selectionActive ? 4 : 3),
            showConnectOnly ? "mt-0" : "mt-8 border-t border-border pt-6",
          )}
        >
          {pageLoading ? (
            <MediaPostsGridSkeleton />
          ) : !connected ? (
            <MediaPostsEmptyState
              kind="not-connected"
              onRefresh={refreshAccounts}
            />
          ) : channelsQuery.isError ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-border bg-hover px-6 py-16 text-center">
              <h2 className="text-base font-semibold text-foreground">
                Couldn't load accounts
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                Check your Buffer connection and try again.
              </p>
              <button
                type="button"
                className="mt-6 text-sm font-medium text-foreground underline underline-offset-2"
                onClick={refreshAccounts}
              >
                Retry
              </button>
            </div>
          ) : channels.length === 0 ? (
            <MediaPostsEmptyState
              kind="no-channels"
              onRefresh={refreshAccounts}
            />
          ) : postsQuery.isError ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-border bg-hover px-6 py-16 text-center">
              <h2 className="text-base font-semibold text-foreground">
                Couldn't load posts
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                Something went wrong loading sent posts for this account.
              </p>
              <button
                type="button"
                className="mt-6 text-sm font-medium text-foreground underline underline-offset-2"
                onClick={() => {
                  void postsQuery.refetch();
                }}
              >
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <MediaPostsEmptyState kind="no-posts" />
          ) : (
            <MediaPostsGrid
              items={items}
              selectedIds={selectedIds}
              selectionActive={selectionActive}
              onOpen={setDetailPost}
              onToggleSelect={toggleSelect}
              onDelete={(post) => requestDelete([post])}
            />
          )}
        </div>
      </div>

      {detailPost && !selectionActive ? (
        <MediaPostsDetailDialog
          post={detailPost}
          channelName={activeChannel?.name}
          onClose={() => setDetailPost(null)}
          onRequestDelete={() => requestDelete([detailPost])}
        />
      ) : null}

      {pendingDelete.length > 0 ? (
        <MediaPostsDeleteConfirm
          posts={pendingDelete}
          error={deleteError}
          busy={deleteMutation.isPending}
          onCancel={() => {
            setPendingDelete([]);
            setDeleteError(null);
          }}
          onConfirm={() => confirmDelete(pendingDelete)}
        />
      ) : null}
    </div>
  );
}
