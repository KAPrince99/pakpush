# Agentic workflow problems

Living log of problems found while building the Pakpush seller agent, now called **Push**.

Last updated: 25 Dec 2026, after the six-step posting path and the attach-finished-look plan.

Update this file as new problems appear. Keep each item factual: what happened, why it mattered, and whether it is still open. When work is planned next, record what is about to be solved and how.

Related docs: [agent-tool-audit.md](./agent-tool-audit.md) · [backend-layers.md](./backend-layers.md)

Status key:

- **Open** — still happening, or the fix is planned and not built
- **About to solve** — the next planned work, with the approach already chosen
- **Fixed** — the product no longer behaves this way
- **Workaround** — still true in some local setups, with a known way around it

Locked product rules that these problems sit against:

- Claude chooses tools. Push never posts.
- One shared caption for every selected channel.
- The seller approves in the Push sheet.

---

## Open

### 1. Claude is not told that a finished look already exists

**When:** 25 Dec 2026  
**Request:** `Dress Diego in the sea blue jeans and red nike jacket`, then `create a caption so i can post it`

The look turn worked. The chat showed Diego, Sea blue Jeans, Red Nike jacket, **On-model image generated**, and the Library link.

On the caption turn, Claude received leftover chat text. The saved assistant line was still `The on-model image is being created.` The screen hides that line after the image is ready. Claude still reads it. History is role and content only. The saved update rows are not sent back.

The prompt does tell Claude that this chat has a completed job ID. That is how the caption turn found the right job. Claude is still not told the finished look itself: Diego, Red Nike jacket, Sea blue Jeans, picture ready.

After captioning, Claude said it had no record of starting Diego and asked to start the look again. The job was already completed on that same chat. Conversation history said the image was being created. Conversation state said the look had finished. State should win. That attach step is planned and not built.

### 2. Caption wrote the wrong clothes and `#ProjectName`

**When:** same Diego caption turn

`generate_caption` ran on the completed Diego job. The caption described a burgundy jacket and patchwork denim, then ended with `#ProjectName #FashionForward`.

The caption model sees the finished image. The garment hints are only slot names such as `top, bottom`, not the catalog names. The On-Model project title is literally `Project Name`, which is where `#ProjectName` comes from. Claude then treated the mismatched caption as proof the picture was a different look.

### 3. A caption-for-posting request does not prepare the Push sheet

**When:** same Diego chat

The seller asked to create a caption so they could post it. Posting happens from the Push sheet. The current caption turn writes a caption and stops. Claude then compared leftover status text with the caption words, apologized, and asked to start Diego again.

The confirmed flow is:

- Use the finished picture from this chat
- Write one caption for that picture, using the clothes that were used
- Keep the chat reply simple: **Caption written**
- Show a link: **open push sheet to prepare content**
- Open the sheet only when that link is clicked
- Fill the sheet with the generated photo and caption
- Do not draft anything
- Do not save a draft until the seller closes the sheet and chooses save, discard, or keep editing

That flow is not built. The sheet still opens from a saved `prepare_post_draft`.

### 4. Later messages in the same chat do not remember the finished look and caption

**When:** same Diego chat, after the caption turn

After the look and caption exist, the next message should still know: this look finished, this caption was written, this photo belongs to the sheet. The saved wait sentence and the long caption apology are still what later turns can read. Rebuilding Claude history from saved tool rows is step 6 of the posting path. It comes after the finished look, caption, posting request, short reply, and sheet are connected.

### 5. Saved chats are missing below the desktop sidebar

The chat list lives in the left sidebar while Push is open. That sidebar is `hidden` below `lg`. The in-box Chats button was removed. On a narrower screen there is no chat list.

### 6. The 10 live Agent-mode test cases are still unrun as a set

The signed-in checklist in the Agent Live Test Cases plan covers catalog, missing items, wait, failed jobs, one shared caption, draft approval, never posting, and missing Buffer or catalog. Individual live looks have been tried. The full set has not been recorded as passed.

### 7. Production still needs the Anthropic key in Vercel

Local Push can read `ANTHROPIC_API_KEY` from the app `.env`. A deployed app needs the same key in Vercel. That deploy step was asked about and is not recorded as done.

---

## About to solve

The Diego caption failure came from several disconnected parts. The look finished. Claude was given a job ID, not a finished-look record. The caption writer saw the picture, plus only `top, bottom` and the placeholder `Project Name`. After the caption, Claude compared leftover chat text with the caption words. The sheet stayed closed because no posting content was prepared.

The connected path is six steps. Work starts with step 1. Later steps stay in this order after step 1 is proven.

### 1. The finished look has to stay attached to the chat

**Status:** about to solve. Suggestion A is chosen. The seller agreed, with ownership, identification, and prompt adjustments.

**What we are solving:** After a look finishes, the chat must still own that look. When the seller later asks for a caption, Claude should receive the finished job already saved on this chat: the ID, that it is completed, the model, the garments, and that the picture is ready.

**How we are solving it:** Keep `active_job_id` as the source of truth. Do not add another agent or another tool.

Before Claude handles a new message:

1. Confirm the conversation belongs to this seller.
2. Read `active_job_id`.
3. Load that generation and confirm it belongs to this seller and this chat.
4. Treat the look as finished only when status is `completed` and the output image is present.
5. Resolve the model name from `model_ref`.
6. Resolve garment names for this same job.
7. Build a typed `FinishedLook` record.
8. Put that record into Claude’s system prompt.

The typed record is the contract: job ID, completed status, model, top, bottom, and that the image is ready. The backend keeps the image URL so later caption work can load it by job ID. Claude does not need the image URL in this first step.

Garment names are resolved in this order:

1. Catalog item IDs already saved on this conversation for this same job, from `start_on_model_generation`
2. If those IDs are missing, recover the item ID from the generation garment URL’s stable catalog storage path
3. Look up that catalog item for this seller and use its current name
4. If that fails, use find-tool results from the same assistant turn that started this job
5. If none of those work, leave the garment unknown. In the prompt, write `Unknown`. Claude must not guess.

Do not match full image URLs. Do not borrow a garment from another chat or another job. `on_model_generations` currently stores `top_front_url` and `bottom_front_url`. It does not store catalog item IDs. This step adds no new columns.

Job states Claude receives:

- Completed with output image: full finished-look record
- Processing: existing active-job context
- Failed: existing failed-job context; do not reuse that job
- No job: no finished-look context

A completed row with no output image is not ready. If no finished look exists, the prompt does not include a literal `null` or an empty finished-look section.

The finished-look prompt section tells Claude the look has already been generated, not to start another generation just because the seller asked for a caption, to use that job ID, to use the provided names, and not to invent garment names. A later request for a different model, garment, or background can still start a new look.

This step does not change caption writing, the Push sheet, chat transcript rewriting, or database columns. First prove that the next message in the same chat receives the correct finished-look record.

### 2. Caption writing has to use that finished look

**Status:** next after step 1. Not started.

**What we are solving:** The caption should be written from the finished picture, and it should know the clothes that were used.

**How we are solving it:** Load the finished job by ID. Pass the matched catalog garment names into the caption instructions. Keep the image as the visual source. Omit the placeholder project name `Project Name` so captions stop ending with `#ProjectName`.

### 3. “Create a caption so I can post” has to mean the posting path

**Status:** later. Not started.

**What we are solving:** That request prepares content for posting from the Push sheet. It is not a caption that sits in the chat and then gets argued over.

**How we are solving it:** Use the finished picture from this chat. Write one caption. Do not draft. Do not auto-open the sheet.

### 4. The chat reply after caption has to stay simple

**Status:** later. Not started.

**What we are solving:** After the caption is written, the chat should show that the caption is ready. It should not compare leftover status text with the caption words, apologize, or ask to start the look again.

**How we are solving it:** After a successful caption-only turn, save a short ready line. The confirmed sheet flow then shows **Caption written** and **open push sheet to prepare content**. If caption fails, keep the failure text.

### 5. The Push sheet has to receive the photo and the caption

**Status:** later. The open behavior is already confirmed. Not built.

**What we are solving:** Posting happens from the sheet. The sheet needs the finished picture and the caption.

**How we are solving it:** Show **Caption written** and the link **open push sheet to prepare content**. Open the sheet only when that link is clicked. Fill the sheet with the generated photo and caption. Closing the sheet still uses save draft, discard, or keep editing.

### 6. Later messages in the same chat have to remember this

**Status:** later. Comes after the path above is connected.

**What we are solving:** After the look and caption exist, the next message should still know the finished look, the written caption, and that the photo belongs to the sheet.

**How we are solving it:** Make later Claude history match current state. A finished look should not still be remembered as `The on-model image is being created.` Visible chat rows stay as they are now. This is the earlier memory cleanup, moved after the posting path.

Items 5–7 in **Open** are outside this six-step path.

---

## Fixed

### Lab and first live loop

#### Fake Anthropic keys cannot call Claude

A mock key sent to the real API fails. The lab used a scripted Claude stand-in (`AGENT_LAB_MOCK_CLAUDE=1`) until a real key was in place.

#### Anthropic onboarding mixed CLI login and API keys

The Claude console offered “Your own machine” / `ant` CLI, cloud, CI, and “somewhere else.” The Windows lab and the later Next.js server both needed a normal API key in `.env`.

#### The lab printed full Claude requests

The terminal dumped requests, responses, tool calls, and tool results. The useful view was the tool result, such as the catalog list.

#### Lab tools did not match real app APIs

The lab used product-shaped IDs and mock channels. Real On-Model create is URL/slot based. Real channel IDs come from Buffer. Real job IDs are UUIDs.

#### On-Model docs were stale

Older docs said backgrounds were missing and both garments were required. The real API allows at least one garment and supports background presets and scenes.

#### Dummy On-Model output could not be captioned

Default dummy output was `/dummy/front.jpeg`. Caption and draft schemas require a public HTTPS image URL. Dummy rehearsal later used a placehold.co HTTPS URL. Live caption/draft tests used a completed live On-Model image.

#### App Anthropic setup was missing at first

The key lived only in `agent-lab/.env`. The app had no Anthropic env, no SDK, no Claude loop, and no `/api/v1/agent`. Those pieces were added later. The key still must not be committed.

#### Agent mode reset when leaving Home

Turning Agent mode on, leaving Home, and coming back restored the tool cards. Mode lived only in the URL. A cookie plus persist fixed it. A later URL-hydration race could turn Agent mode back on after it was cleared; `suppressUrlHydration` stopped that.

#### Chat messages vanished when leaving Home

The first live agent kept the thread only in local UI state. Leaving Home wiped the messages. Saved chats now live in `agent_conversations` and `agent_messages`.

#### The agent asked the seller to check back later

After starting On-Model, Claude said the job was processing and asked the seller to check in. The UI did not poll, did not say Completed, and did not open the Buffer sheet.

#### The job ID was lost

On check-in, Claude said it had no job ID and asked the seller to paste it. Without that ID it could start a second generation for the same look. The image was already in Library. Conversations now store `active_job_id`, and the prompt tells Claude to reuse it.

#### Chat data ignored the project state rules

Saved chats were loaded with `fetch` in `useEffect` and copied into `useState`. Project rules keep server data in React Query. Open-chat UI state later moved to Zustand. Context stayed only for server-injected first paint.

#### React Compiler skipped `use-agent-chat`

Manual `useMemo` dependencies did not match the compiler’s inferred dependencies. The memo was removed.

#### Streamed status was overwritten by a later GET

After a send, `invalidateQueries` could replace a live “Found …” line with a stale “Looking …” line, or with `activityText: null`. Structural sharing and later GET payloads had to keep the newer status.

#### Duplicate assistant bubbles after the first stream event

The stream sent `conversationId` early. The client then appended the assistant reply again after GET. The send path now skips a second append when that reply is already present.

#### Conversations table was missing

`GET /api/v1/agent/conversations` returned 500 `PGRST205` until `067_agent_conversations.sql` existed. Direct DB over IPv6 failed; the migration had to be applied through a reachable path.

#### Message `parts` column was missing

`GET` conversation returned 500 `column agent_messages.parts does not exist` until migration `068_agent_message_parts.sql` was applied. IPv6 `db.` host failed; the IPv4 pooler worked.

### Push UI

#### The first agent UI looked like a chat app

A full-page Claude-style chat did not match the product. Home stayed a tool dashboard. Push became a Sidekick-style helper: blinking mark at the bottom right, overlay chat, tool cards still visible.

#### Opening an old chat always reopened the Buffer sheet

If a saved chat already had a draft and `Completed`, the sheet opened on every visit. The sheet now opens only for a draft created in the current visit. After close or post, revisiting that chat leaves the sheet closed.

#### Opening Push hid or shifted the tool cards

The first overlay either removed the cards or pushed them aside. The chat now overlaps the cards. The cards stay in place.

#### The Buffer sheet was trapped inside the Push box

The sheet rendered inside the chat overlay, so it appeared in the indoor space of the chat. `.push-box-in` used `translate`, which created a containing block for `position: fixed`. The sheet now portals to `document.body`.

#### Task cards used the wrong chrome

Early cards were boxed, used bouncing dots, and hid the chosen item until expand. The approved signal is a borderless update row, glare while running, the square Push box loader, a Buffer-style check when done, and a result label such as `Red Flower Shirt selected`.

#### Live list rows treated the first item as selected

Dummy lists were short, so falling back to the first catalog item, model, or background looked fine. Live lists are longer. An earlier fix kept unfinished rows at `Catalog ready`, `Model selected`, and `Background selected`. Those generic labels later proved wrong, because they still checked off work the seller never chose. New turns now use the find tools.

#### User messages sat too far left after the chat was widened

Block bubbles grew to the max width. User messages now use `w-fit` and sit on the right, like Claude / OpenAI.

#### Send button sat below the compact textarea

Absolute `bottom-2` on a short field dropped the button. The composer now centers the send button in the field.

#### Global CSS kept the chat scrollbar

A project scrollbar rule overrode default hiding. `.scrollbar-none` needed higher specificity.

### Dummy vs live

#### Local Push stayed on dummy after `.env` was changed

Commenting out `AGENT_PUSH_DUMMY=1` in `.env` was not enough. The restarted Next process still inherited `AGENT_PUSH_DUMMY=1` from the shell. Next.js prefers an existing `process.env` value over `.env`. The first “live” look still saved the dummy caption and the placehold.co dummy image. Dummy must be off in the process environment, then the server restarted.

#### Dummy generation skipped live credit settlement

Local `.env` had `GENERATION_MODE=live`, while dummy Push jobs completed without the live `markOnModelGenerationCompleted` credit path. Dummy is for UI rehearsal. Live looks must run with dummy off.

### Tests and local verification

#### Apps tests broke when Home started loading the agent shell

`AppsPage` imported the agent chat, which pulled `useOnModelGeneration` and `server-only`. Catalog and tool-filter tests needed that hook mocked. `BufferPostSheet` also needed `next/dynamic` so tests would not import server-only code.

#### Agent-mode close control matched two buttons

The avatar and the X were both named Close Push. Tests had to use `findAllByRole`.

#### Cursor’s IDE browser was usually signed out

`/apps` redirected to `/sign-in`, so many UI checks could not run there. Signed-in Chrome on the desktop was the fallback. Computer-use was sometimes aborted mid-check.

#### Continue POST could be mistaken for conversation GET

The test fetch mock used `startsWith("/api/v1/agent/conversations/")`. The continue route had to be matched first, or the continue POST received conversation JSON.

#### Reopened chats duplicated generation rows

Continue originally saved `get_generation_status` again on the second turn. Reopen then showed Checking / generation twice. Continue now skips persisting that tool on the second turn.

### Later live Push

#### Live Push replies were too long

**When:** 24 Dec 2026, first live look  
**Request:** `Dress Amani in the Red Flower Shirt on the Ivory background`

Claude wrote a long wait paragraph, then reprinted the caption, `#ProjectName` cleanup, channel list, and timing. Dummy already used two short lines. The prompt line `Keep the final reply short and concrete.` did not stop this.

Live and dummy now share `SELLER_AGENT_REPLIES`. Send saves the wait line when a job starts and no draft exists. Continue saves the approval line when a draft is ready. Catalog questions can still stay longer. The historical Red Flower Shirt chat was reopened and showed the short approval line.

#### Stale wait text stayed after the image was generated

The row said **On-model image generated**, and the chat still kept the processing paragraph. `displayedAssistantReply` now hides wait text when the job is completed or failed, and shows the short wait line only while the job is running. The saved assistant content is still the wait sentence. That leftover text is what Claude reads on the next turn. See Open item 1.

#### A second look in the same chat showed the first look’s labels

**When:** 24 Dec 2026  
**Request:** `Dress Ren in the camo pants and the red Nike jacket in the yellow hallway background`

Library showed the correct Ren look. The rows still said Red Flower Shirt, Amani, and Ivory, because labels were taken from the first start in the whole chat. Each message now labels from its own cards and the latest start.

#### Finished looks had no way back to the image

After generation, the seller had to hunt for the image. A completed On-Model row now says **You can look at it here**, and `here` opens `/library/on-model/{jobId}`.

#### A missing catalog image failed with a vague row

**When:** 24 Dec 2026  
**Request:** `Dress Diego in the puffy green jackets and israel shorts`

Generation failed with `Unable to load source image.` Israel Shorts pointed at a storage object that returned 404. The row said `Failed Failed` and `Image failed`. The seller re-uploaded the shorts. Failed rows now say **On-model image failed**.

#### A failed job was reused on the next request

The prompt told Claude to reuse any stored job ID. After the Diego failure, asking again only checked the old failed job. Failed jobs now start a new generation. Completed jobs are reused only when the seller asks to caption or draft that same look.

#### Returning from Library restarted caption and draft work

After a look-only request, opening Library unmounted Push. Coming back remounted it. Auto-continue saw a completed job and no draft, then wrote captions, asked for channels, and later saved a draft. The seller had only asked to generate an image. Remounting also reset the in-memory continue guard, so the same chat could continue more than once.

Auto-continue is gone. A look request makes the image and stops. Caption and draft run only when the seller asks. The seller confirmed that fix.

#### Debug instrumentation broke the chat hook

While diagnosing the second-look labels, a debug edit left a duplicate `}, [` in `use-agent-chat.ts` and the app failed to parse. The syntax was repaired. Instrumentation was later removed after the seller asked for cleanup.

#### Chats could not be deleted

Saved chats had no delete control. Delete now removes the conversation and its messages. Generated images stay in Library.

#### The first sidebar pass left Explore Tools in place

Chats were added below Explore Tools. The seller asked for a swap: Push open shows chats in the sidebar; Push closed shows Explore Tools. Destinations stay. That swap is in the current sidebar code.

### 25 Dec live Push

#### Update rows checked off work the seller never chose

**When:** 24 Dec 2026, still open until the find tools landed  
**Request:** `Dress Amani`

Push correctly did not start an image. The strip still showed **Catalog ready**, **Model selected**, and **Background selected**. `list_models_and_backgrounds` loaded both lists in one call, and the chat split that into two selected rows. Incomplete looks also dumped the catalog and picked ivory.

New tools are `find_catalog_items`, `find_model`, and `find_background`. A row appears only when that tool runs. Running says **Looking for Amani**. A real match says **Amani selected**. An unnamed background is skipped. `Dress Amani` asks only which clothes Amani should wear.

#### Chat list returned 404 after the sidebar move

**When:** 25 Dec 2026

`GET /api/v1/agent/conversations` returned 404 from the sidebar chat list. Unsigned curl first got an HTML not-found page. After the route recompiled, the handler ran: unsigned became 401 JSON, signed-in later returned 200. The seller confirmed the list loaded. Debug instrumentation was then removed.

#### The local server kept the old tool-card module

After the find-tool rewrite, `seller-agent-activity` imported `isAgentFindToolName` while Turbopack still served the old `tool-cards` module. The local server had to be restarted before sign-in returned 200.

#### Send had no working indicator

After a message was sent, the chat waited until the first tool row. The seller asked for a sign that Push was working. A bordered bubble was rejected. Three bouncing dots now show after send until a tool row is running.

#### Typo look failed because the catalog photo was gone

**When:** 25 Dec 2026  
**Request:** `Dress Ayo in green puffy jacket and cago pants`

Push matched Ayo and the puffy jacket, asked about Camo Pants, then failed the image because Camo Pants storage was missing. That failure is the catalog-photo delete bug below.

#### Library delete removed catalog photos

**When:** 25 Dec 2026  
**Request:** `Dress Ayo in green puffy jacket and cago pants`

The catalog row for Camo Pants still had its name and URL. Storage no longer had the file. Push stores the catalog URL on the look, and Library delete removed every stored URL on that look, including `/catalog/` photos. Look delete now skips catalog paths. Catalog delete is what removes a catalog photo. Missing files still need a re-upload.

---

## Workarounds

### Dummy caption and draft still need a public image URL

`/dummy/front.jpeg` is still not a public HTTPS URL. Dummy Push drafts use the placehold.co image. A live caption or draft needs a completed live On-Model image, or dummy rehearsal with that public dummy URL.

### Dummy rehearsal stays in the repo

`AGENT_PUSH_DUMMY=1` still skips Claude and live generation. That path is for tests and UI rehearsal. Local live Push needs dummy off in both `.env` and the shell environment.

### Continue API still exists after auto-continue was removed

`POST /api/v1/agent/conversations/[id]/continue` can still caption and draft if something calls it. The chat UI no longer auto-calls it. A look-only request should stay stopped unless the seller asks for a caption or draft.

### Looks still store catalog photo URLs

On-Model jobs keep the catalog image URL. Look delete no longer removes those catalog files. Copying each catalog photo onto the look at create time was deferred. A catalog photo that is already missing still has to be re-uploaded before that look can generate.

### Old list-tool chats still need a read path

Saved chats from before the find tools still contain `list_catalog_items` and `list_models_and_backgrounds`. New turns write only the find tools. Old conversations stay readable through the legacy labels.

---

## How to add the next problem

Copy this block under **Open**, under **About to solve** when the next work is chosen, or under **Fixed** after it is solved:

```md
### Short title

**When:** date, and the request or screen if useful

What happened. Why it mattered. What the product should do instead.
```
