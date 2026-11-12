"use client";

import { memo, type ComponentType } from "react";
import {
  BarChart2,
  Bookmark,
  Heart,
  MessageCircle,
  Repeat2,
  Send,
  Share,
  Share2,
  ThumbsUp,
} from "lucide-react";
import { PhoneFrame } from "@/features/buffer/components/previews/phone-frame";
import {
  PreviewAvatar,
  PreviewCaption,
  PreviewMedia,
  firstCaptionLine,
} from "@/features/buffer/components/previews/preview-media";
import type {
  BufferChannelPreviewService,
  ChannelPhonePreviewModel,
} from "@/features/buffer/lib/buffer-channel-preview";

type PreviewProps = { model: ChannelPhonePreviewModel };

const InstagramPostPreview = memo(function InstagramPostPreview({
  model,
}: PreviewProps) {
  if (model.format === "story") {
    return (
      <PhoneFrame dark label="Instagram Story" screenClassName="p-0">
        <div className="relative min-h-[28rem]">
          <PreviewMedia
            imageUrls={model.imageUrls}
            alt={`${model.channelName} story`}
            aspectClassName="absolute inset-0 h-full min-h-[28rem]"
            className="bg-black"
            imageClassName="object-cover"
          />
          <div className="absolute inset-x-0 top-0 z-10 space-y-3 bg-gradient-to-b from-black/50 to-transparent p-3 pt-4">
            <div className="flex gap-1">
              <span className="h-0.5 flex-1 rounded-full bg-white" />
              <span className="h-0.5 flex-1 rounded-full bg-white/35" />
            </div>
            <div className="flex items-center gap-2">
              <PreviewAvatar
                name={model.channelName}
                avatarUrl={model.avatarUrl}
                sizeClassName="size-7"
              />
              <span className="text-sm font-semibold text-white">
                {model.handle}
              </span>
              <span className="text-xs text-white/70">1h</span>
            </div>
          </div>
        </div>
      </PhoneFrame>
    );
  }

  const caption = model.caption.trim();

  return (
    <PhoneFrame label="Instagram">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <PreviewAvatar
          name={model.channelName}
          avatarUrl={model.avatarUrl}
          sizeClassName="size-8"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{model.handle}</p>
        </div>
        <span className="text-lg leading-none text-zinc-500" aria-hidden>
          ···
        </span>
      </div>
      <PreviewMedia
        imageUrls={model.imageUrls}
        alt={`${model.channelName} Instagram post`}
        aspectClassName="aspect-[4/5]"
      />
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-3">
          <Heart className="size-6 stroke-[1.6]" />
          <MessageCircle className="size-6 stroke-[1.6]" />
          <Send className="size-6 stroke-[1.6]" />
        </div>
        <Bookmark className="size-6 stroke-[1.6]" />
      </div>
      <div className="space-y-1 px-3 pb-4">
        <p className="text-sm font-semibold">128 likes</p>
        <p className="whitespace-pre-wrap text-sm leading-snug">
          <span className="font-semibold">{model.handle}</span>{" "}
          {caption || (
            <span className="italic text-zinc-400">No caption yet</span>
          )}
        </p>
        <p className="text-[0.7rem] uppercase tracking-wide text-zinc-400">
          2 hours ago
        </p>
      </div>
    </PhoneFrame>
  );
});

const FacebookPostPreview = memo(function FacebookPostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame label="Facebook" screenClassName="bg-[#F0F2F5]">
      <article className="m-2 overflow-hidden rounded-lg bg-white">
        <div className="flex items-start gap-2.5 px-3 pt-3">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-10"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.95rem] font-semibold text-[#050505]">
              {model.channelName}
            </p>
            <p className="text-xs text-[#65676B]">2h · Public</p>
          </div>
          <span className="text-lg leading-none text-[#65676B]" aria-hidden>
            ···
          </span>
        </div>
        <div className="px-3 py-2">
          <PreviewCaption
            text={model.caption}
            className="text-[0.95rem] text-[#050505]"
          />
        </div>
        <PreviewMedia
          imageUrls={model.imageUrls}
          alt={`${model.channelName} Facebook post`}
          aspectClassName="aspect-[4/5]"
        />
        <div className="flex items-center justify-between px-3 py-2 text-xs text-[#65676B]">
          <span>24</span>
          <span>3 comments · 1 share</span>
        </div>
        <div className="mx-3 border-t border-[#CED0D4]" />
        <div className="grid grid-cols-3 gap-1 px-2 py-1.5 text-sm font-semibold text-[#65676B]">
          <span className="inline-flex items-center justify-center gap-1.5 py-2">
            <ThumbsUp className="size-4" /> Like
          </span>
          <span className="inline-flex items-center justify-center gap-1.5 py-2">
            <MessageCircle className="size-4" /> Comment
          </span>
          <span className="inline-flex items-center justify-center gap-1.5 py-2">
            <Share2 className="size-4" /> Share
          </span>
        </div>
      </article>
    </PhoneFrame>
  );
});

const LinkedInPostPreview = memo(function LinkedInPostPreview({
  model,
}: PreviewProps) {
  const caption = model.caption.trim();
  const showMore = caption.split(/\n/).length > 3 || caption.length > 160;

  return (
    <PhoneFrame label="LinkedIn" screenClassName="bg-[#F3F2EF]">
      <article className="bg-white">
        <div className="flex items-start gap-2.5 px-3 pt-3">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-12"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#000000E6]">
              {model.channelName}{" "}
              <span className="font-normal text-[#00000099]">· 1st</span>
            </p>
            <p className="line-clamp-1 text-xs text-[#00000099]">
              Professional update
            </p>
            <p className="text-xs text-[#00000099]">2h · Public</p>
          </div>
          <span className="text-lg leading-none text-[#00000099]" aria-hidden>
            ···
          </span>
        </div>
        <div className="px-3 py-2">
          <PreviewCaption
            text={model.caption}
            clampLines={3}
            className="text-sm text-[#000000E6]"
          />
          {showMore ? (
            <span className="mt-0.5 block text-sm text-[#00000099]">
              …see more
            </span>
          ) : null}
        </div>
        <PreviewMedia
          imageUrls={model.imageUrls}
          alt={`${model.channelName} LinkedIn post`}
          aspectClassName="aspect-[4/5]"
        />
        <div className="flex items-center justify-between px-3 py-2 text-xs text-[#00000099]">
          <span>48 reactions</span>
          <span>6 comments · 2 reposts</span>
        </div>
        <div className="mx-3 border-t border-[#EDEDED]" />
        <div className="grid grid-cols-4 gap-1 px-1 py-1.5 text-xs font-semibold text-[#00000099]">
          <span className="inline-flex flex-col items-center gap-0.5 py-2">
            <ThumbsUp className="size-4" /> Like
          </span>
          <span className="inline-flex flex-col items-center gap-0.5 py-2">
            <MessageCircle className="size-4" /> Comment
          </span>
          <span className="inline-flex flex-col items-center gap-0.5 py-2">
            <Repeat2 className="size-4" /> Repost
          </span>
          <span className="inline-flex flex-col items-center gap-0.5 py-2">
            <Send className="size-4" /> Send
          </span>
        </div>
      </article>
    </PhoneFrame>
  );
});

const TwitterPostPreview = memo(function TwitterPostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame dark label="Twitter / X" screenClassName="bg-black text-[#E7E9EA]">
      <article className="border-b border-[#2F3336] px-3 py-3">
        <div className="flex gap-3">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-10"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-1 text-[0.95rem]">
              <span className="font-bold">{model.channelName}</span>
              <span className="text-[#71767B]">@{model.handle}</span>
              <span className="text-[#71767B]">· 2h</span>
            </div>
            <PreviewCaption
              text={model.caption}
              className="text-[0.95rem] text-[#E7E9EA]"
              emptyLabel="No post text yet"
            />
            <PreviewMedia
              imageUrls={model.imageUrls}
              alt={`${model.channelName} Twitter post`}
              fit="contain"
              className="rounded-2xl border border-[#2F3336]"
            />
            <div className="flex items-center justify-between pt-1 text-[#71767B]">
              <span className="inline-flex items-center gap-1 text-xs">
                <MessageCircle className="size-4" /> 12
              </span>
              <span className="inline-flex items-center gap-1 text-xs">
                <Repeat2 className="size-4" /> 4
              </span>
              <span className="inline-flex items-center gap-1 text-xs">
                <Heart className="size-4" /> 86
              </span>
              <span className="inline-flex items-center gap-1 text-xs">
                <BarChart2 className="size-4" /> 1.2K
              </span>
              <span className="inline-flex items-center gap-2 text-xs">
                <Bookmark className="size-4" />
                <Share className="size-4" />
              </span>
            </div>
          </div>
        </div>
      </article>
    </PhoneFrame>
  );
});

const ThreadsPostPreview = memo(function ThreadsPostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame dark label="Threads" screenClassName="bg-black text-white">
      <article className="border-b border-zinc-800 px-3 py-3">
        <div className="flex gap-3">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-9"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{model.channelName}</p>
                <p className="truncate text-xs text-zinc-500">@{model.handle}</p>
              </div>
              <span className="text-xs text-zinc-500">2h</span>
            </div>
            <PreviewCaption
              text={model.caption}
              className="text-sm text-white"
              emptyLabel="No thread text yet"
            />
            <PreviewMedia
              imageUrls={model.imageUrls}
              alt={`${model.channelName} Threads post`}
              aspectClassName="aspect-[4/5]"
              className="rounded-xl border border-zinc-800"
            />
            <div className="flex items-center gap-5 pt-1 text-zinc-400">
              <Heart className="size-5" />
              <MessageCircle className="size-5" />
              <Repeat2 className="size-5" />
              <Send className="size-5" />
            </div>
          </div>
        </div>
      </article>
    </PhoneFrame>
  );
});

const TikTokPostPreview = memo(function TikTokPostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame dark label="TikTok" screenClassName="bg-black p-0">
      <div className="relative min-h-[32rem]">
        <PreviewMedia
          imageUrls={model.imageUrls}
          alt={`${model.channelName} TikTok post`}
          aspectClassName="absolute inset-0 h-full min-h-[32rem]"
          className="bg-zinc-900"
          imageClassName="object-cover"
        />
        <div className="absolute bottom-24 right-2 z-10 flex flex-col items-center gap-4 text-white">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-10 ring-2 ring-white"
          />
          <span className="flex flex-col items-center gap-1 text-xs">
            <Heart className="size-7 fill-white" />
            214
          </span>
          <span className="flex flex-col items-center gap-1 text-xs">
            <MessageCircle className="size-7" />
            18
          </span>
          <span className="flex flex-col items-center gap-1 text-xs">
            <Share2 className="size-7" />
            Share
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-1 bg-gradient-to-t from-black/80 to-transparent p-3 pb-5 pr-16">
          <p className="text-sm font-semibold text-white">@{model.handle}</p>
          <PreviewCaption
            text={model.caption}
            className="line-clamp-2 text-sm text-white"
            emptyLabel="No caption yet"
          />
          <p className="truncate text-xs text-white/80">
            Original sound - {model.channelName}
          </p>
        </div>
      </div>
    </PhoneFrame>
  );
});

const PinterestPostPreview = memo(function PinterestPostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame label="Pinterest" screenClassName="bg-[#EFEFEF] p-3">
      <article className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <PreviewMedia
          imageUrls={model.imageUrls}
          alt={`${model.channelName} Pinterest pin`}
          aspectClassName="aspect-[2/3]"
        />
        <div className="space-y-2 p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-zinc-900">
              {firstCaptionLine(model.caption, 80, "Untitled Pin")}
            </p>
            <span className="shrink-0 rounded-full bg-[#E60023] px-3 py-1 text-xs font-semibold text-white">
              Save
            </span>
          </div>
          <div className="flex items-center gap-2">
            <PreviewAvatar
              name={model.channelName}
              avatarUrl={model.avatarUrl}
              sizeClassName="size-6"
            />
            <p className="truncate text-xs text-zinc-600">{model.channelName}</p>
          </div>
        </div>
      </article>
    </PhoneFrame>
  );
});

const YouTubePostPreview = memo(function YouTubePostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame label="YouTube" screenClassName="bg-white p-3">
      <article className="space-y-2">
        <div className="relative overflow-hidden rounded-xl">
          <PreviewMedia
            imageUrls={model.imageUrls}
            alt={`${model.channelName} YouTube thumbnail`}
            aspectClassName="aspect-video"
          />
          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[0.65rem] font-medium text-white">
            0:48
          </span>
        </div>
        <div className="flex gap-2.5">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-9"
          />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold text-zinc-900">
              {firstCaptionLine(model.caption, 90, "Untitled video")}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {model.channelName} · 1.2K views · 2 hours ago
            </p>
          </div>
        </div>
      </article>
    </PhoneFrame>
  );
});

const GenericPostPreview = memo(function GenericPostPreview({
  model,
}: PreviewProps) {
  return (
    <PhoneFrame label={model.serviceLabel}>
      <div className="space-y-3 p-3">
        <div className="flex items-center gap-2">
          <PreviewAvatar
            name={model.channelName}
            avatarUrl={model.avatarUrl}
            sizeClassName="size-9"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{model.channelName}</p>
            <p className="truncate text-xs text-zinc-500">{model.serviceLabel}</p>
          </div>
        </div>
        <PreviewCaption text={model.caption} />
        <PreviewMedia
          imageUrls={model.imageUrls}
          alt={`${model.channelName} post`}
          aspectClassName="aspect-square"
          className="rounded-lg"
        />
      </div>
    </PhoneFrame>
  );
});

const PREVIEW_BY_SERVICE: Record<
  BufferChannelPreviewService,
  ComponentType<PreviewProps>
> = {
  instagram: InstagramPostPreview,
  facebook: FacebookPostPreview,
  linkedin: LinkedInPostPreview,
  twitter: TwitterPostPreview,
  threads: ThreadsPostPreview,
  tiktok: TikTokPostPreview,
  pinterest: PinterestPostPreview,
  youtube: YouTubePostPreview,
  generic: GenericPostPreview,
};

/** Renders the phone UI for one channel from the social preview library. */
export const ChannelServicePreview = memo(function ChannelServicePreview({
  model,
}: PreviewProps) {
  const Preview = PREVIEW_BY_SERVICE[model.previewService] ?? GenericPostPreview;
  return <Preview model={model} />;
});
