# PakPush caching audit

Audit date: 29 Dec 2026. Source: commit `b003d4f` on `master`, Next.js 16.2.9, TanStack Query 5.101.1, `@clerk/nextjs` 7.5.9.

This is a read-only audit of the source code, the installed library code, and the local Next.js docs. A few public, signed-out responses from `https://www.pakpush.com` were also checked. Signed-in production traffic, database timings, and Supabase dashboard settings were not inspected. Anything that depends on them is marked **unverified**.

References use `path:line`.

---

## A. Executive summary

PakPush caches almost entirely in the browser. Supabase is the source of truth, and nearly every request that reaches the server queries it again.

- **Browser.** React Query holds server data in memory for the life of the tab. Most data counts as fresh for 60 seconds. Library data counts as fresh for 30 seconds, and Buffer channels never go stale. Next.js also reuses recently visited pages for 30 seconds.
- **Server.** There is no general server-side cache. The app uses no Next.js data caching, no React `cache()`, and no in-memory data cache. All 29 API routes are dynamic.
- **One real server-side cache.** Buffer channels are copied into `buffer_connections.channels`. The copy has no expiry.
- **Redis and BullMQ are not used** for caching or for anything else. On-Model jobs run on Vercel Queues. Other generation jobs run through Next `after()`.
- **Images** live in one public Supabase Storage bucket. User images skip the Next.js image optimizer, so they rely on Supabase's delivery and the browser's HTTP cache.
- **The main costs come from repeated work.** Each auth check makes three sequential database calls. Many reads, including one-second job polling, also call Clerk's Backend API. Publishing re-fetches the live Buffer channel list several times in one request.
- **The main correctness gaps** are a Buffer channel refresh that returns cached data, missing invalidation after agent activity and job completion, and a likely refetch loop in agent chat.
- **Redis caching is not justified yet.** Fixing the repeated work and the invalidation gaps should come first. Redis is worth reconsidering if measurements later show expensive reads that are shared or repeated across requests.

### Terms used in this report

| Term | Meaning here |
| --- | --- |
| Frontend caching | A reusable copy in the browser, such as React Query. |
| Server-side caching | A reusable copy on the server that avoids a slower lookup. |
| Database persistence | The authoritative record in Postgres. |
| Snapshot | A stored record of what an external service returned at one time. It is not kept in sync. |
| CDN caching | Copies held by hosting or delivery infrastructure. |
| Temporary in-memory storage | A variable that lives for one request or one page session. |

---

## B. Complete caching inventory

"Default refetch" means TanStack Query v5 refetches stale data on mount, window focus, and reconnect.

| Application area | Service/technology | What is cached or stored | Where it is cached | Freshness/TTL | Invalidation method |
| --- | --- | --- | --- | --- | --- |
| Global client data | React Query (`lib/query/client.ts:3-12`) | Defaults for all queries | Browser memory | 60s fresh; unused data dropped after 5 min (library default) | Per-mutation updates, default refetch, page reload |
| Usage and credits | React Query (`hooks/usage/use-usage-summary.ts:9`) | Plan, wallet, ledger, spend per period | Browser memory | 60s | `invalidateUsageSummary` on create, retry, settle, caption |
| Brand settings | React Query (`hooks/brand/use-brand-settings.ts:8`) | Brand defaults | Browser memory | 60s | `setQueryData` on save |
| Brand settings | Module variable (`features/brand/brand-defaults-cache.ts:20`) | Background, scene, model ID | Browser memory | Page lifetime | Overwritten on load and save; never cleared |
| Catalog | React Query (`hooks/catalog/use-catalog-items.ts:27`) | Catalog list | Browser memory | 60s | `setQueryData` on create, update, delete |
| Saved models | React Query (`hooks/user-models/use-user-models.ts:27`) | User model list | Browser memory | 60s | `setQueryData` on add and delete |
| Saved models | Module variable (`features/models/catalog.ts:17`) | Copy of user models | Browser memory | Page lifetime | Overwritten by sync hook and mutations |
| Studio tours | React Query (`hooks/studio-onboarding/use-studio-tour-persistence.ts:33`) | Tour status per studio | Browser memory | 60s | Optimistic write, then `setQueryData` |
| Studio tours | localStorage (`features/studio-tour/storage.ts`) | Dismissed flag, e.g. `pakstudios.on-model.tour.completed` | Browser disk | No expiry | Removed on migration or reset |
| Generation jobs | React Query (e.g. `hooks/on-model-generations/use-on-model-generation.ts:13`) | Job status and output | Browser memory | 60s; polls every 1s while active (2.5s for legacy tools) | Seeded on create, retry, open; removed on delete |
| Library list | React Query infinite query (`hooks/library/use-library-items.ts:36`) | Pages of 12 items per filter | Browser memory | 30s | Invalidated on create, retry, delete, rename |
| Library detail | React Query (`hooks/library/use-library-item.ts:16`) | One library item | Browser memory | 30s | Overwritten from list; removed on delete |
| Library project gallery | React Query (`hooks/library/use-library-project-generations.ts:21`) | Completed jobs in a project | Browser memory | 30s | Default refetch only |
| Publish image picker | React Query infinite query (`hooks/studio/use-studio-publish-images.ts:14`) | Completed images | Browser memory | 30s | Default refetch only |
| Buffer connection | React Query (`hooks/buffer/use-buffer-connection.ts:11`) | Connected flag | Browser memory | 60s | Manual refetch; 3s poll during handoff |
| Buffer channels | React Query (`hooks/buffer/use-buffer-channels.ts:28`) | Channel list | Browser memory | Never stale; dropped 5 min after last use | Manual refresh (broken, see D1) |
| Buffer channels | Supabase (`services/buffer/buffer-connection.service.ts:118`) | Channel list snapshot | `buffer_connections.channels` | No TTL | Forced live fetch on publish; cleared on reconnect |
| Buffer tokens | Supabase (`services/buffer/buffer-post.service.ts:21`) | OAuth tokens (persistence) | `buffer_connections` | Provider `expires_in` | Refreshed within 60s of expiry or after a 401 |
| Post history | React Query (`hooks/buffer/use-succeeded-buffer-publishes.ts:13`) | Latest 60 posts per channel | Browser memory | 60s | Invalidated on publish; optimistic delete |
| Latest post for images | React Query (`hooks/buffer/use-latest-buffer-publish.ts:11`) | Latest publish for an image set | Browser memory | 60s | Invalidated on publish |
| Drafts | React Query (`hooks/buffer/use-prepare-content-drafts.ts:15`) | Draft list | Browser memory | 60s | Patched and invalidated on save and delete |
| Agent chat list | React Query (`hooks/apps/use-agent-conversations.ts:9`) | Conversation summaries | Browser memory | 60s | Patched on send and delete |
| Agent conversation | React Query (`hooks/apps/use-agent-conversation.ts:12`) | Messages, job status, draft | Browser memory | 60s | Stream patches; invalidated after send and when a job is finished |
| Agent history build | Per-call `Map` (`services/agent/claude-history.service.ts:200`) | Job lookups | Server memory | One function call | Discarded |
| Agent conversation read | Per-call `Map` (`services/agent/agent-conversation.service.ts:104`) | Job statuses | Server memory | One function call | Discarded |
| Agent UI | Cookies (`features/apps/agent-mode-persist.ts:50`, `agent-chat-persist.ts:44`) | Mode flag and open chat ID | Browser cookie | 1 year | Overwritten or cleared by the UI |
| Studio sessions | Zustand (e.g. `features/on-model/store/on-model-store.ts:129`) | Active job and project IDs, project name, inputs | Browser memory | Page lifetime | Session reset |
| Navigation | Next.js Router Cache (`next.config.ts:21-24`) | Rendered page payloads | Browser memory | 30s dynamic, 180s static | Expiry or reload; no `router.refresh` |
| Landing page | Next.js prerender + Vercel CDN | `/`, not-found, icons | Vercel CDN | No revalidation; observed `X-Vercel-Cache: HIT` | New deployment (assumed from Next defaults) |
| Build assets | Vercel CDN | `/_next/static/*` | CDN and browser | Observed `max-age=31536000, immutable` | Hashed filenames |
| Local images | Next.js Image optimizer | Resized `/public` images | Optimizer cache / Vercel CDN | 4h minimum (Next 16 default); observed CDN HIT | Expiry |
| User images | Supabase Storage (`services/storage/generation-storage.service.ts:151`) | Uploads, outputs, exports | Bucket `generations`, delivered to browser | 3600s `max-age` (SDK default) | Expiry; no cache busting |
| User profile | Supabase (`services/users/user.service.ts:111`) | Copy of Clerk email, name, avatar | `users` | No TTL | Rewritten on every `syncCurrentUser` |
| Posts | Supabase (`services/buffer/buffer-publish.service.ts:260`) | Record of what was sent to Buffer (persistence) | `buffer_publish_operations`, `buffer_publish_channel_attempts` | Permanent | Local cancel or hide only |
| Flat Lay detection | Supabase (`lib/ai/flat-lay/detection-from-generation.ts:37`) | OpenAI detection for one job | `flat_lay_generations` | Life of the job | Cleared on retry |
| Idempotency | Supabase (e.g. `services/captions/caption-operations.service.ts:79`) | Result or ID for one request key | Eight operation tables | No TTL | None; deleted with the user |
| Credits | Postgres (persistence) | Running balance | `user_credit_wallets.balance` | Authoritative | Updated by credit RPCs |

### B1. Frontend details

**Setup.** `getQueryClient` creates one client per browser tab (`lib/query/client.ts:16-26`). The only configured defaults are `staleTime: 60_000` and `retry: 1`. No code sets `gcTime`, `refetchOnWindowFocus`, `refetchOnMount`, or `refetchOnReconnect`, so TanStack's defaults apply. Polling pauses while the tab is in the background. `QueryProvider` supports server hydration (`lib/query/provider.tsx:24`), but nothing uses it. Queries are not persisted.

**Keys.** Every query key comes from a factory in `lib/query/keys.ts` and follows `[area, kind, ...params]`. Invalidating a prefix such as `["library", "list"]` covers every filtered list. No key in use contains a user ID.

**Strategies differ by area.**

- Most queries use the 60-second default.
- Library and the publish image picker use 30 seconds.
- Buffer channels use `Infinity` and skip retries on rate-limit errors.
- Job queries poll while `pending` or `processing`. On-Model, Flat Lay, Image Reference, and Virtual Try-On poll every 1000 ms. The older tools poll every 2500 ms.
- Catalog, saved models, and agent chats are read over HTTP. Almost everything else is read through Server Actions.
- Catalog, saved models, and brand patch the cache directly. Library and usage invalidate. Post deletion and agent sends are optimistic with rollback.
- Only the Library list is preloaded on the server (`app/(app)/(shell)/library/page.tsx:38-51`). It is also the only query using `placeholderData: keepPreviousData`. `useLibraryItem` accepts `initialData`, but its page does not pass any.
- The Library list copies each item into the detail cache (`features/library/components/library-view.tsx:76-80`).
- A few reads bypass React Query inside event handlers: the agent caption sheet (`features/apps/components/agent-chat-shell.tsx:153`), `savedProjectName` (`features/library/lib/saved-studio-photo.ts:40`), and the batch read in `hooks/flat-lay-generations/use-open-flat-lay.ts:57`.

**Other client state.** Ten Zustand stores exist and none use the `persist` middleware. They keep IDs and form inputs, while job payloads stay in React Query. The only React context carries the initial agent-mode flag. Other module variables hold UI state only (`features/library/library-browse-url.ts:17`, `features/studio-tour/post-handoff.ts:3`, `features/apps/agent-mode-persist.ts:5`). There is no sessionStorage, IndexedDB, Cache API, or service worker. There is no `router.refresh`, `router.prefetch`, or custom `prefetch` on links.

### B2. Backend and API details

**Next.js caching is off.** `cacheComponents` is not enabled. The codebase has no `next/cache` import, so there is no `unstable_cache`, `revalidatePath`, `revalidateTag`, `updateTag`, or `refresh`. There is no `'use cache'`, no React `cache()`, no `force-cache`, and no route segment `dynamic` or `revalidate`.

In this Next.js version, `fetch` is not cached by default (`node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md:11`) and Route Handlers are not cached by default (`01-getting-started/15-route-handlers.md:51`).

**All 29 Route Handlers** under `app/api` were built as dynamic. Unless noted, each calls `requireCurrentUser()` and returns JSON with no cache headers.

| Group | Routes | Notes |
| --- | --- | --- |
| Generation create and retry | `flat-lay`, `on-model`, `image-reference`, `virtual-try-on` under `generations` and `generations/[id]/retry` (8) | POST, 60s limit |
| Generation status | `[id]` for the same four tools (4) | GET; no frontend caller |
| Catalog and models | `catalog/items`, `catalog/items/[id]`, `user-models`, `user-models/[id]`, `user-models/from-generation` (5) | GET reads Supabase every time |
| AI | `captions/generate`, `flat-lay/detect-products` (2) | POST; captions support idempotent replay |
| Publishing | `buffer/publishes`, `buffer/publish-attempts/[id]/cancel` (2) | POST with idempotency |
| Agent reads and edits | `v1/agent/conversations`, `[id]`, `[id]/caption-sheet` (3) | GET can also update stored activity text |
| Agent streams | `v1/agent`, `v1/agent/conversations/[id]/continue` (2) | `Cache-Control: no-cache, no-transform`, 120s limit |
| Buffer OAuth | `buffer/connect`, `buffer/callback` (2) | Redirects; 10-minute OAuth cookies |
| Queue consumer | `queues/on-model-generation` (1) | Vercel Queue callback, 300s limit |

Signed-out requests to two live GET routes returned `401`, `Cache-Control: public, max-age=0, must-revalidate`, and `X-Vercel-Cache: MISS`. Headers on signed-in responses are **unverified**.

**Server Actions.** All 35 files in `actions/` and all 24 in `server/queries/` are `"use server"`. None touch Next.js caches. Several are unused, including the Apply AI actions, which have no route.

**Pages.** Only `app/(app)/layout.tsx` and the Library list page load data on the server. Every signed-in page is dynamic.

**Middleware.** `proxy.ts` runs Clerk auth and redirects. It does no caching and sets no cache headers.

**Outbound fetch.** The four Buffer calls set `cache: "no-store"` (`lib/buffer/client.ts:61, 88, 147, 201`). Three image downloads set no option (`services/generations/image-resolver.service.ts:20`, `services/buffer/instagram-feed-images.service.ts:12`, `services/user-models/user-model.service.ts:98`).

**Module state on the server.** Only two warn-once flags and PostHog client singletons. No data is kept between requests.

### B3. Supabase and database details

Live data access uses the service-role client in `lib/supabase/admin.ts`, created per call with no custom fetch. The cookie-based and browser clients have no live callers.

The migrations contain no views, no materialized views, and no read-only aggregate functions. Totals for usage and Library are computed in application code. The wallet balance is authoritative accounting state maintained by RPCs, so it is persistence. `buffer_connections.expires_at` is the only expiry column. There is no cron or cleanup job.

| Data | Kind | How it is refreshed |
| --- | --- | --- |
| Buffer channels | Cache | Forced fetch on publish, reconnect, or a missing or invalid copy. `channels_fetched_at` is written but never checked. |
| Clerk profile in `users` | Synchronized copy | On every `syncCurrentUser`. `requireCurrentUser` reuses the stored row. |
| Buffer account ID | Persistence | On reconnect |
| Posts | Persistence / snapshot | Never re-read from Buffer |
| Brand, catalog, drafts, chats | Persistence | On mutation |
| Usage totals | Computed per request | Every request |
| Idempotency records | Duplicate protection | Replay only for the same key |

### B4. External services

| Service | Responses cached? | What is stored or reused | Refresh and deduplication |
| --- | --- | --- | --- |
| Buffer | Channels only | Channels, tokens, account ID, and sent-post records in Supabase | No TTL. Live fetch costs one organizations call plus one call per organization. No in-flight deduplication. |
| Clerk | No app cache | Profile copy in `users` | `auth()` reads the session. `currentUser()` calls Clerk's Backend API each time (`node_modules/@clerk/nextjs/dist/cjs/app-router/server/currentUser.js`). Clerk SDK internals are **unverified**. |
| OpenAI | No | Generated images and detection results are product records | Retries reuse outputs already saved for the same job. Flat Lay skips detection if the job has it. No `prompt_cache_key`; provider-side caching is **unverified**. |
| Anthropic | No | Chat messages in Supabase | No `cache_control` in `services/agent/run-seller-agent.service.ts:76-94`. Up to 12 tool-loop iterations per turn. |
| Vercel Queues | Not applicable | Job messages | Idempotency key `{id}:{updated_at}` |
| PostHog | Not applicable | Outbound analytics and logs | Initialized in both `instrumentation-client.ts` and `app/layout.tsx:10-14` |
| Paystack, Stripe, Vapi, ElevenLabs | Not integrated | Names appear only in Apply AI resume text. Upgrades are a "coming soon" modal with an email link. | Not applicable |

Idempotency tables replay a result only when the same key is sent again. The UI and the agent generate a new key on every call (for example `hooks/on-model-generations/use-create-on-model-generation.ts:57` and `services/agent/on-model-agent.service.ts:232`), so replay rarely happens in practice.

### B5. Redis and background jobs

**Redis is not used for application data caching, and it is not present in the project at all.** There is no Redis or BullMQ client in `package.json`, either lockfile, the source, `agent-lab`, or `.env.example`. There are therefore no Redis keys, TTLs, invalidation rules, shared instances, or failure handling to report.

The jobs Redis might otherwise do are handled elsewhere:

- **Queue:** Vercel Queues for On-Model (`services/on-model-generations/enqueue-on-model-generation.ts:47`, `vercel.json`). Flat Lay, Image Reference, and Virtual Try-On use `after()` (line 16 of each `schedule-*-job.ts`).
- **Locks and concurrency:** the Postgres function `claim_on_model_generation` (`supabase/migrations/029_on_model_generation_capacity.sql`) allows one active job per user and four concurrent calls. Claims go stale after 150 seconds (`services/on-model-generations/queue.ts:12`).
- **Sessions:** Clerk.
- **Rate limiting:** none at the application level.

### B6. Images and media

- **Storage** keeps the original file. Here that is the Supabase `generations` bucket.
- **Transformation** produces a different version of a file, such as a resized JPEG. Here sharp and the Next.js optimizer do this.
- **Caching** keeps a temporary copy so the same bytes can be served faster. Here that is the browser, the Vercel CDN, and presumably Supabase's CDN.

**Storage.** Every upload goes through `uploadToGenerationsBucket` (`services/storage/generation-storage.service.ts:151-173`) with `upsert: true` and no `cacheControl`, so the SDK sends `max-age=3600`. URLs are public. No Supabase image transforms are used. The bucket is not defined in migrations, and its live headers and CDN behavior are **unverified**.

**Transformation.** `resolveImageInput` (`services/generations/image-resolver.service.ts:54-110`) resizes inputs before each AI call and discards the result. On-Model, Flat Lay, and Image Reference use 1280px JPEG at quality 82. `toInstagramSizedImage` (`lib/buffer/instagram-export.ts:48-75`) builds 1080×1350 or 1080×1920 JPEGs for every publish. `sharp.cache` is not configured. Generated outputs are stored as returned by OpenAI.

**Display.** `AppImage` turns off optimization for remote URLs (`components/ui/app-image.tsx:47`), and `LibraryImage` uses a plain `<img>`. Thumbnails therefore download the full-size file. Only local `/public` images go through the optimizer. `useDownloadImage` fetches a blob each time.

**Copies and references.**

- A generated image is stored once at `{userId}/{generationId}/output.webp`.
- Saving a generation as a model copies it to `{userId}/presets/` (`services/user-models/user-model.service.ts:138-141`).
- Each publish operation writes its own export under `buffer/{userId}/{operationId}/`. These are never reused or deleted.
- Reopening a saved photo in a studio downloads it in the browser and uploads it again as a new file on the next generation (`features/library/lib/saved-studio-photo.ts:11-33`).
- Drafts, post history, and agent looks store the original URL. Deleting a generation removes its files without checking those references (`services/on-model-generations/on-model-generation-write.service.ts:445`).

---

## C. Data-flow examples

### C1. Dashboard statistics (usage and credits)

The home page `/apps` shows no statistics. The usage summary is the closest equivalent.

1. `HeaderPlanCredits` calls `useUsageSummary("month")` (`features/usage/components/header-plan-credits.tsx:12`). Studio editors share the same key. The Usage page starts on `"week"`, which is a separate entry (`features/usage/components/usage-view.tsx:157`).
2. On a miss, the Server Action `getUsageSummaryAction` calls `syncCurrentUser`: one Clerk API call, one `users` upsert, and two wallet RPCs.
3. `getUsageSummaryForUser` (`services/usage/credit.service.ts:552-578`) reads the plan again, runs both wallet RPCs again, and loads the whole ledger for the period. It sums spending in JavaScript.
4. The result is cached only in React Query for 60 seconds.
5. Creating or retrying a studio job, finishing a watched job, and generating a caption in the post sheet invalidate all usage keys.

### C2. Posts and scheduled posts

1. `MediaPostsView` waits for the connection query, then the channel query, then `useSucceededBufferPublishes` (`features/media-posts/components/media-posts-view.tsx:28-46`).
2. `listSucceededBufferPublishesAction` leads to one joined Supabase query over `buffer_publish_channel_attempts` and `buffer_publish_operations` (`services/buffer/buffer-publish.service.ts:841-927`). Buffer is not contacted.
3. Publishing goes through `usePublishPreparedBufferPosts` to `POST /api/buffer/publishes`. The service claims an idempotency row, checks channels live, writes an operation per channel, exports images, calls Buffer, and stores the Buffer post ID.
4. On success the client invalidates post history and latest-publish keys.
5. Deleting removes the item optimistically. A future scheduled post is cancelled in Buffer. Other posts are only hidden locally.
6. Whether a post can still be cancelled is inferred from `scheduled_at` (`lib/buffer/media-posts-delete.ts`). The detail dialog keeps the "Scheduled" label after that time passes (`features/media-posts/components/media-posts-detail-dialog.tsx:51-58`).

### C3. Buffer channels

1. `BufferConnectionWarmup` loads the connection flag for every signed-in user.
2. Studios, Library detail actions, Media Posts, and the post sheet call `useBufferChannels`.
3. `listBufferChannelsQuery(false)` calls `listBufferChannels`, which returns the Supabase copy if one exists (`services/buffer/buffer-post.service.ts:119-131`).
4. On a miss, the service reads tokens, queries Buffer, and writes the copy back.
5. React Query then keeps the list indefinitely while it is in use.
6. Publishing forces a live fetch and updates Supabase, but does not update the browser copy. The agent reads the Supabase copy.

### C4. Brand defaults

1. `BrandDefaultsHydrator` runs `useBrandSettings` on every signed-in page (`features/brand/components/brand-defaults-hydrator.tsx:12`).
2. `getBrandSettingsAction` calls `syncCurrentUser`, then reads one row from `user_brand_settings`.
3. An effect copies the values into the module variable and seeds untouched studio stores.
4. New studio sessions read that variable synchronously (for example `features/on-model/store/on-model-store.ts:100-102`).
5. Saving writes to Supabase and updates both browser copies (`hooks/brand/use-upsert-brand-settings.ts:26-29`).

### C5. Agent conversations

1. The open chat ID comes from a cookie into `useAgentChatStore`.
2. `useAgentConversations` and `useAgentConversation` call the `/api/v1/agent/conversations` routes.
3. `getAgentConversationForActor` (`services/agent/agent-conversation.service.ts:543-639`) loads the conversation, all messages, any draft, the active job, and each older job. It may write corrected activity text.
4. Sending calls `POST /api/v1/agent`. `sendAgentChatForActor` rebuilds history from Supabase, saves the message, and runs Claude. Each tool reads Supabase directly. Stream events patch the React Query cache.
5. Afterwards the client invalidates and refetches the conversation.

### C6. Generation job status

1. Studio creation stores the returned job in React Query. Agent creation puts the job ID in the conversation cache.
2. `useOnModelGeneration` polls `getOnModelGenerationQuery` every second.
3. Each poll calls Clerk, upserts the user, runs two wallet RPCs, and reads the job row.
4. The Vercel Queue consumer updates that row as work progresses.
5. Polling stops at `completed` or `failed`. In a studio, usage is then invalidated. In agent chat, only the conversation is invalidated.

### C7. Library

1. The Library page loads the first 12 items on the server.
2. `listLibraryItemsForUser` scans projects in batches of 24 and loads completed jobs from up to four tables.
3. `useLibraryItems` uses that page as `initialData` and fetches later pages through a Server Action.
4. Each list item seeds the detail cache, so opening a card is usually instant.

---

## D. Caching problems and inefficiencies

### High priority

**D1. Refreshing Buffer channels returns the cached list.** `refresh` calls `fetchQuery` with `staleTime: Infinity` (`hooks/buffer/use-buffer-channels.ts:42-47`). TanStack returns existing data without running the query in that case (`node_modules/@tanstack/query-core/build/modern/queryClient.js:187-189`). I confirmed this against the installed library. The refresh controls in the post sheet, Media Posts, and the handoff flow only reach the server when the browser has no cached list.

**D2. Likely refetch loop in agent chat.** When a job is finished, an effect invalidates the conversation and depends on `conversationQuery.data?.messages` (`hooks/apps/use-agent-chat.ts:44-79`). The custom `structuralSharing` returns a newly parsed object (`hooks/apps/use-agent-conversation.ts:15-47`), so each response should produce a new `messages` array and run the effect again. The whole `continueMutation` object is also a dependency. This is inferred from the code and **unverified** at runtime. Check the network tab with a finished look open.

**D3. Job polling is expensive.** Every one-second poll uses `syncCurrentUser` (`server/queries/on-model-generations/get-on-model-generation.ts:12` and its siblings). That is one Clerk API call and four sequential database calls, including a write. The GET routes built for polling already use the cheaper `requireCurrentUser` and have no frontend caller.

**D4. Publishing repeats live Buffer lookups.** `publishPreparedBufferPostsForActor` forces a refresh once (`buffer-publish.service.ts:717`), then twice more per channel (lines 251 and 518). For one organization and three channels, that is 7 refreshes and 14 Buffer calls before any post is created.

**D5. Every auth check runs wallet maintenance.** `requireCurrentUser` and `syncCurrentUser` both call `ensureCreditWallet` and discard the result (`services/users/user.service.ts:79, 107`). Both RPCs take a row lock (`supabase/migrations/049_credit_reservations.sql:135, 251`), and the second already calls the first internally (line 246).

**D6. Agent activity leaves credits and Library stale.** Agent jobs and captions spend credits, but the agent hooks only update chat keys and, in one case, drafts. The header stays mounted, so its balance can remain stale until a window refocus after 60 seconds or another invalidation.

### Medium priority

**D7. Missing or mistimed invalidation.**

- Library is invalidated when a job starts, but it lists only completed jobs. Completion refreshes usage alone (`hooks/usage/use-invalidate-usage-on-settle.ts`). In practice the inactive list usually refetches on the next visit, unless it was reloaded in between.
- `libraryKeys.projectGenerations` and `bufferKeys.studioImages` are never invalidated.
- Retrying one job in a Flat Lay batch updates only the single-job key, while the studio reads status from the batch key (`hooks/flat-lay-generations/use-retry-flat-lay-generation.ts:63`, `use-flat-lay-studio-generate.ts:103-111`).
- Renaming a project skips the detail cache (`hooks/projects/use-update-project-name.ts:22`).
- Deleting a post skips latest-publish. Editing drafts skips the conversation that embeds them.
- Usage is not refreshed on completion if the user has left the studio.

**D8. The Buffer channel copy never expires.** Changes made in Buffer stay hidden until a publish or reconnect. An empty list is cached the same way. `clearBufferChannelsCache` is unused.

**D9. Reads go through Server Actions.** Next.js dispatches client Server Actions one at a time (`node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md:206`). Media Posts adds a three-step waterfall on top. This also conflicts with `docs/backend-layers.md`.

**D10. Startup repeats work.** A cold signed-in load costs about 18 Supabase calls and 2 Clerk calls before page data: 3 in the layout, 4 for brand, 4 for Buffer status, and 7 for usage. The header loads a month of ledger rows to show a plan and balance the layout had already fetched.

**D11. Client caches survive sign-out.** Nothing clears React Query or the module variables when the user changes. Whether Clerk's sign-out keeps the same page alive is **unverified**. If it does, the next user in that tab could briefly see the previous user's data. The tour flags in localStorage are also shared across accounts, and a leftover flag is copied to the server for whoever signs in next (`hooks/studio-onboarding/use-studio-tour-persistence.ts:45-58`).

**D12. Library paging rescans from the start.** Each page begins at offset 0 and discards earlier items (`services/library/list-library-items.service.ts:209-245`). The image picker does something similar (`services/buffer/list-studio-publish-images.service.ts:143-166`). Both load full rows. The default project sort on `updated_at` has no matching index.

**D13. Agent turns repeat lookups.** One turn re-reads the same conversation and job in history building, status checking, and finished-look loading. Each activity update costs two queries. History is rebuilt for every message, one job at a time, before being cut to 40 (`services/agent/claude-history.service.ts:203-218`).

**D14. Publish exports are rebuilt and accumulate.** `ensureInstagramExportImageUrls` never checks for an existing file, and each channel gets its own copy.

### Lower priority

- **D15. Replacing a catalog photo reuses its URL** when the file type is unchanged (`app/api/catalog/items/[id]/route.ts:62`), so browsers may show the old image for up to an hour.
- **D16. Full-size images are used as thumbnails.**
- **D17. Library seeding.** The server fetches the first page even when the client has it, and React Query ignores `initialData` in that case. The seed is stamped with client time. The detail-seeding effect runs on every render because `items` is a new array.
- **D18. Partial lists.** Several mutations create a one-item or empty list when none was cached, and mark it fresh (for example `hooks/catalog/use-create-catalog-item.ts:66`).
- **D19. Duplicate copies.** Brand defaults and saved models exist in both React Query and module variables. The same job exists under generation and Library keys with different freshness.
- **D20. Redundant invalidations.** Per-channel `publishHistory` calls repeat the prefix call, and channel-scoped `latestPublish` keys have no reader.
- **D21. Unbounded reads.** The ledger, catalog, conversation list, and messages have no row limit. Latest-publish scans the user's 100 most recent operations in memory (`buffer-publish.service.ts:162-189`). Bulk Library delete sends one Server Action per item.
- **D22. No recovery for stuck jobs.** There is no scheduled cleanup, so a job stuck in `processing` keeps being polled.

---

## E. Redis opportunities

No production timings were available, so these judgments rest on the shape of the code. Most PakPush data is private to one user, cheap to read by indexed key, and already cached in that user's browser. A Redis lookup would replace one network call with another and add invalidation work.

### Candidates, only if measurements justify them

| Operation | Why it could help | Try first |
| --- | --- | --- |
| Library list and image picker | Most expensive read path | A single SQL query or view with cursor paging. Consider a short-lived per-user cache only if that is still slow. |
| Clerk ID to user ID mapping | Runs on every request | Remove the wallet RPCs from auth. A small per-process memory cache would also cover this. |
| Flat Lay detection by image hash | Saves a paid AI call for repeated images | Measure repeat rate. The pre-detect route has no UI caller, and retries deliberately discard detection. |
| Usage totals for long periods | Aggregation grows with history | Aggregate in SQL. |

### Keep on existing mechanisms

- **Brand, catalog, saved models, tours, drafts, Buffer status:** single indexed reads. React Query is enough. I suggested catalog earlier in conversation; on inspection, reusing the list within one agent turn is the better fix.
- **Buffer channels:** the Supabase copy already avoids API calls. Add an expiry there.
- **Job status:** a primary-key read. Cheaper auth and slower polling address the cost.
- **Agent conversations:** frequently written and assembled per user.
- **Credits, idempotency, job claims:** need transactional guarantees from Postgres.
- **Images:** belong in object storage and a CDN.
- **AI replies and captions:** users expect fresh output. Anthropic prompt caching is the relevant tool for repeated prompt prefixes.

Outside caching, Redis would be a reasonable fit for rate limiting agent messages or holding a short lock around Buffer token refresh. Those are separate needs.

---

## F. Recommended caching architecture

1. **Supabase Postgres** remains the only source of truth. It also holds the few snapshots of external data, each with a checked timestamp. Expensive lists and totals move into SQL.
2. **Services** own freshness rules and reuse data within a single request. React `cache()` can deduplicate auth during a render.
3. **GET Route Handlers** serve client reads and polling, with explicit `private, no-store` headers. Server Actions handle mutations.
4. **React Query** is the single browser cache for server data. Freshness follows how often data changes: longer for brand and tours, shorter for active data. One helper per domain invalidates every affected key. The cache is cleared when the user changes. The layout can preload shared startup data.
5. **Zustand** keeps UI state and IDs only.
6. **Next.js and the Vercel CDN** cache public static pages and assets. Per-user data stays out of shared caches.
7. **Supabase Storage and its CDN** deliver images. Files get unique URLs so they can be cached for a long time, and grids get thumbnails.
8. **Provider prompt caching** covers repeated AI prompt content.
9. **Redis**, if introduced later, sits behind one service-layer helper with per-user keys, a TTL on every key, invalidation on write, and fallback to Postgres on failure.

---

## G. Prioritized action plan

### Keep as they are

- React Query as the main cache, with central key factories.
- Optimistic updates with rollback for post deletion and agent sends.
- The Supabase-backed Buffer channel cache, with a live check at publish time.
- Postgres for credits, idempotency, and job claims.
- Static prerendering of the landing page and uncached per-user API responses.
- Reusing saved outputs when retrying a job.

### Improve existing implementation

1. Make channel refresh bypass the browser cache (D1).
2. Confirm and stop the agent refetch loop (D2).
3. Poll through the existing GET routes, slow the interval over time, and use `requireCurrentUser` for reads (D3).
4. Fetch live Buffer channels once per publish request (D4).
5. Invalidate usage and Library after agent activity, and invalidate all image lists when a job finishes or is deleted (D6, D7).
6. Move wallet maintenance off the auth path and combine the RPCs (D5).
7. Clear client caches on user change (D11).
8. Add an expiry to the stored Buffer channels and sync the browser copy after publishing (D8).
9. Load startup data once in the layout, give the header a balance-only read, and move remaining reads to GET routes (D9, D10).
10. Rewrite Library and picker queries in SQL and add missing indexes (D12, D21).
11. Reuse lookups within an agent turn and evaluate Anthropic prompt caching (D13).
12. Reuse publish exports per source image and format, and define cleanup (D14).
13. Use unique paths for replaced images, longer cache lifetimes, and thumbnails (D15, D16).
14. Tidy seeding, partial-list writes, and redundant keys (D17-D20).

### Introduce Redis caching

- Nothing now.
- After the fixes above, measure database load and latency. Revisit the Library list first if it is still a bottleneck.

### Avoid introducing additional caching

- Credit balances and plan checks used for authorization.
- Idempotency records and job locks.
- Active job status and agent conversations on the server.
- Simple per-user settings and lists on the server.
- A second cache in front of Buffer channels.
- Shared CDN or Next.js caching of per-user responses.
- More module-level copies of React Query data.
