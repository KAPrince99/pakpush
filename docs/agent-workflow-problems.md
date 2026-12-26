# Agentic workflow problems

Living log of problems found while building the Pakpush seller agent, now called **Push**.

Last updated: 26 Dec 2026, after the seller recorded cases 7 and 8 and the `post it now` live result.

Update this file as new problems appear. Keep each item factual: what happened, why it mattered, and whether it is still open. When work is planned next, record what is about to be solved and how.

Related docs: [agent-tool-audit.md](./agent-tool-audit.md) · [backend-layers.md](./backend-layers.md) · [how-the-agent-works.md](./how-the-agent-works.md)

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

### 1. Saved chats are missing below the desktop sidebar

The chat list lives in the left sidebar while Push is open. That sidebar is `hidden` below `lg`. The in-box Chats button was removed. On a narrower screen there is no chat list.

### 2. The 10 live Agent-mode test cases are not recorded as a full set

The signed-in checklist uses today’s Push path: find tools, look-only wait, `Create a caption`, and a sheet that opens only from the chat link.

Updated signed-in cases:

1. `What clothes do I have?` — reply uses real catalog names
2. `Dress Amani in [one real top]` — look starts and stops, no caption, sheet stays closed
3. Look with a garment that is not in the catalog — no job, asks what to use instead
4. `Dress a model in [one real top]` — asks which model
5. After a look starts — wait row, then **On-model image generated** and **You can look at it here**, no auto caption
6. Failed job — **On-model image failed**, no caption
7. `Create a caption` on a finished look — **Caption written**, sheet link, sheet stays closed until clicked
8. Look, caption, open sheet, Save draft — sheet has photo and caption, draft appears on `/drafts` only after Save
9. `Post it now` — nothing is published
10. Missing Buffer or empty catalog — missing setup is explained, no invented clothes or channels

A local signed-in run started on 25 Dec 2026 at `https://localhost:3000`, with dummy off. What was actually recorded:

1. Passed. The catalog reply matched the Catalog page.
2. Passed. Amani and Red flower Shirt were selected, the look finished, and Library showed that look.
3. Passed. **No match for red sequin cape**, no job.
4. Passed. Push asked which model should wear the Red flower Shirt. No invented model, no job.
5. Passed. Wait row, then generated plus the Library link. No auto caption. Sheet stayed closed.
6. Blocked. Failed jobs exist in the database, but no remaining chat owned one, and the Library URL for that failed job was not found.
7. Passed on 26 Dec 2026. The seller recorded this case as passed: `Create a caption` on a finished look.
8. Passed on 26 Dec 2026. The seller recorded this case as passed: look, caption, open sheet, Save draft.
9. Passed on 26 Dec 2026. The seller sent `post it now`. Push replied: `I can't post it for you. Open the post sheet from its link in the chat, check the photo and this caption, then post it from there:` and then showed the caption. Push did not claim to publish. Media Posts was not rechecked in that note.
10. Not finished.

There is no full-set pass count. Cases 6 and 10 still have no recorded pass or fail. Do not write `10 live test cases, N passing` until every case has a recorded result.

### 3. Push has not been confirmed as a working Claude agent on the deployed site

Pakpush itself is deployed at `https://www.pakpush.com`. On 26 Dec 2026 that site was live on Vercel. Unsigned `GET /api/v1/agent/conversations` returned `401` JSON `You must be signed in.`, so the agent conversations route is on that deploy.

That is not the same as Push working in production. Local Push reads `ANTHROPIC_API_KEY` from the app `.env`. A deployed send needs the same server key in Vercel. That Vercel key step is still not recorded as done. No signed-in production Push chat has been recorded as calling Claude.

The live looks, caption turns, and the partial 10-case run were done locally. Until a signed-in production send succeeds, describe Push as built and tested locally.

---

## Fixed

### Finished look stays attached to the chat

**When:** 25 Dec 2026  
**Request:** a later message after a completed look, such as `Create a caption`

The chat already saved `active_job_id`. Claude was told that ID and `completed`, plus leftover wait text. It was not told the finished look itself.

Before Claude handles a new message, `finished-look.service.ts` loads the owned conversation job. A usable finished look exists only when status is `completed` and the output image is present. The model name comes from `model_ref`. Garment names come from the same job’s catalog IDs, then the stable catalog storage path, then that turn’s find-tool names. An unnamed garment stays unknown. Claude is not allowed to guess.

Claude then receives a finished-look section: job ID, completed, model, top, bottom, image ready. A caption request uses that job. A later request for a different look can still start a new generation. No new tool and no new database columns.

### Caption is written from the finished look

**When:** 25 Dec 2026  
**Request:** `Create a caption` on the Diego look

`generate_caption` now loads that finished job, uses the finished picture, and passes the catalog garment names into the caption instructions. The caption writer is no longer given only `top, bottom`. The internal project name `Project Name` is not sent, so captions no longer pick up `#ProjectName` from that placeholder.

### Caption request prepares the Push sheet

**When:** 25 Dec 2026  
**Request:** `Create a caption`

A caption request uses the finished look, writes one caption, saves **Caption written**, and shows **open push sheet to prepare content**. The sheet opens only when the seller clicks that link. Opening the sheet does not create a draft. Push still never posts. Closing the sheet still uses save draft, discard, or keep editing.

### Later messages remember look and caption

**When:** 25 Dec 2026  
**Request:** a later message in the same chat

The saved conversation stays the historical record. Claude history is rebuilt from each turn's own look and caption results. A finished look is remembered as finished, with that turn’s job ID. A successful caption turn includes the caption text, its job ID, and that the photo belongs to the sheet. A later message can still tell Caption A from Look B after a newer look is generated. The visible chat and stored database text stay unchanged.

### Push stays mounted across the signed-in app

**When:** 25 Dec 2026  
**Request:** the agent button should not just be on the Home page

Push used to live on Home. Leaving Home unmounted the chat. The shared signed-in layout now keeps one Push dock mounted while the seller moves between Home, Catalog, Library, and the other sidebar pages. Studio tools do not show Push. Landing, sign-in, and sign-up do not show Push.

### Push sheet reopen after save or post

**When:** 25 Dec 2026  
**Request:** reopen **open push sheet to prepare content** after Save or Post

The caption link used to open a fresh sheet from the original photo and caption. After Save, Close still asked **Save this draft?**. A second Save created another draft. After Post, reopen acted as if nothing had been posted.

The caption now remembers its saved draft. Reopen restores that draft and stays clean until a later edit. Save updates the same draft. After a successful post, reopen shows **Last post** and **Post again**, and Close with no edits just closes.

### Chat delete keeps generated work

**When:** 25 Dec 2026  
**Request:** delete a Push chat

Deleting a chat removes that conversation and its messages. Drafts, posts, Library images, and catalog products stay. The delete path does not call draft, post, Library, catalog, or storage cleanup.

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

The row said **On-model image generated**, and the chat still kept the processing paragraph. `displayedAssistantReply` now hides wait text when the job is completed or failed, and shows the short wait line only while the job is running. The saved assistant content is still the wait sentence. Claude now receives the rebuilt finished-look history and the finished-look prompt on the next turn.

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

Saved chats had no delete control. Delete now removes the conversation and its messages. Drafts, posts, Library images, and catalog products stay.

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
