# How the Push agent works

Living record of how the On-Model seller agent, **Push**, actually works today.

Last updated: 25 Dec 2026, after Push became a signed-in app workspace.

Update this file as the agent is fixed. Keep it in plain language: what the seller sends, what the server does, what Claude receives, what Claude sends back, and what the chat shows. The examples stay close to the live chats we have already walked through.

Related docs: [agent-workflow-problems.md](./agent-workflow-problems.md) · [on-model-feature.md](./on-model-feature.md) · [backend-layers.md](./backend-layers.md)

---

## Who is doing what

Three people, or machines, take part.

**You, the seller,** type a sentence in Push. For example: `Dress Diego in the sea blue jeans and red nike jacket`.

**Push, the app,** saves the chat, runs the tools, waits for the picture, and shows the update rows.

**Claude, the model,** reads the instructions, the chat words, and your new sentence. It chooses which tools to call. It does not look at your catalog by itself. It asks a tool, reads the tool result, then decides the next step.

Push never posts to Instagram, Facebook, or any other network. A post waits for you in the Buffer sheet.

There is also a local dummy rehearsal, `AGENT_PUSH_DUMMY=1`. That path skips Claude. This file records the live Claude path.

---

## The Diego example, end to end

This is the chat that the current work is built around.

1. You send: `Dress Diego in the sea blue jeans and red nike jacket`
2. The picture finishes. The chat shows Diego, Sea blue Jeans, Red Nike jacket, **On-model image generated**, and **You can look at it here**.
3. You send: `Create a caption`

The look turn is already working. The finished look is attached on the next message. Caption writing uses that finished look. A caption request prepares the post sheet. Later messages rebuild Claude history from each turn's own look and caption.

---

## 1. You send the first sentence

You type the look request into Push and press send.

The chat shows your words. If this is a new chat, the chat title becomes those same words, cut to 60 characters if needed.

The server does this in order:

1. Opens this chat, or creates it.
2. Loads the earlier saved messages in this chat, then rebuilds the history Claude receives. For a new chat, there are none yet. The rebuilt history is the last 40 messages. Each look and caption turn is reconstructed from that turn's own tool rows. The seller-facing chat still shows the saved words.
3. Saves your new sentence.
4. Hands Claude the earlier words, plus your new sentence as a separate new message.

Your new sentence is saved on the chat. It is not stuffed into the earlier history, so Claude sees it once.

---

## 2. What Claude receives on the look turn

Claude does not see your catalog, your models, or a finished picture up front. It receives:

1. **Standing instructions.** Dress a model. Use only real IDs from tools. Call a tool only when this request needs it. Skip a background you did not name. Stop after a look if you only asked for a look. Write a short reply. Never post.
2. **A toolbox.** Find a model, find clothes, find a background, start the picture, check the picture, list channels, write a caption, prepare a draft.
3. **Earlier chat words,** if this chat already has messages. Claude gets the saved words. It does not keep last time’s tool IDs.
4. **Your new sentence:** `Dress Diego in the sea blue jeans and red nike jacket`.

Before Claude starts, the server also checks whether this chat already owns a picture job.

- No job: Claude gets the standing instructions only.
- Job still running: Claude is told this chat already has that job ID, and to reuse it.
- Job failed: Claude is told not to reuse that job ID.
- Job completed, and the finished look can be built: Claude gets the finished-look section.
- Job completed, but the finished look cannot be built, for example because the output image is missing: Claude is told this chat has a completed job ID.

On a brand-new look chat, there is no job yet, so there is no finished-look section.

---

## 3. The look loop

Claude reads the sentence and decides what to do. For this request, a happy path looks like this. Claude chooses the tool order. Push does not force it.

**Find Diego.** You named a model, so Claude asks the find-model tool for `Diego`. Push looks through the six On-Model models. An exact name wins. Otherwise every meaningful word must appear in the model name. If one model matches, the tool returns Diego’s real ID and name to Claude.

On screen, the update row first says **Looking for Diego**. When the match lands, that row becomes **Diego selected**.

**Find the jeans.** You named clothes, so Claude asks the catalog tool for `sea blue jeans`. Push looks through your catalog the same way. If one garment matches, Claude gets that garment’s real ID, catalog name, type, and photo.

On screen: **Looking for sea blue jeans**, then **Sea blue Jeans selected**.

**Find the jacket.** Claude asks the catalog tool again, this time for `red nike jacket`.

On screen: **Looking for red nike jacket**, then **Red Nike jacket selected**.

**Skip the background.** You named no background, so Claude leaves the background tool unused. When the picture starts, the studio uses ivory. The update strip shows no background row.

**Start the picture.** Claude now has Diego’s ID, the jacket ID, and the jeans ID. It asks the start tool to dress Diego in those clothes. Push creates an On-Model job, the same kind of job the studio creates. The job ID is saved on this chat as soon as the job starts. Push streams **Creating the on-model image**.

On screen, the wait row says **On-model image generation started**, with the loader.

Claude is told to stop once the picture is started. The chat owns the waiting.

Each tool call is one turn: Claude asks, the server does the work, the result goes back to Claude, Claude decides the next step. Claude may go around this loop up to 12 times. Live updates appear as each tool actually runs.

The same shape works for other look requests. `Dress Amani in the red Sequin cape` finds Amani, finds the cape, starts one picture, and stops.

If this chat already has a job that is still pending or processing, the start tool reuses that job ID.

---

## 4. What Claude sends back, and what you see

Claude’s tool calls stay inside the loop. You see the live updates those calls create.

You see two different answers.

**Live updates** are the rows in the chat. They follow real tool work. A row appears only for a tool that ran. While it runs, it names the search. When it finishes, it names the real match. A lookup that chose nothing stays a plain note, with no check.

**The written reply** comes last. Claude may write a longer sentence. For a look that has started, Push replaces that with the short line: **The on-model image is being created.**

Those two pieces are saved on the assistant message: the update rows, then that short reply.

After this turn, the next Claude request does not get those tool results again. It gets the saved words.

---

## 5. Waiting, then the finished picture

The first request ends while the picture is still being made. Push keeps asking the generation job about every second.

While it is still running, the chat keeps **Creating the on-model image**, and the wait row stays **On-model image generation started**. The written reply stays **The on-model image is being created.**

When the job completes, the wait row becomes **On-model image generated**, and: **You can look at it here.** `here` opens that picture in Library, at `/library/on-model/{jobId}`. The waiting sentence drops away on screen, because the picture is ready.

The database still keeps the old saved reply: `The on-model image is being created.` The chat screen hides that sentence after the picture is ready. On a later message, Claude receives a rebuilt line such as `The look has finished. Job ID: ...` for that look turn.

When the picture lands, Push does **not** send Claude another turn. The chat stops at the finished look. Caption, channels, and the Buffer sheet wait until you ask.

That is the happy path for a look-only request.

There is still a continue route, `/api/v1/agent/conversations/{id}/continue`. That route tells Claude the picture is ready, then asks it to write a caption and prepare a draft. The Push chat no longer calls that route after a look. A look-only chat stays on the finished picture.

---

## 6. The finished look stays attached to the chat

This work is now in the live path. After the look finishes, the chat still owns that picture job. The job ID stays saved on the conversation as `active_job_id`.

The generation row itself has no chat ID. The chat owns the look because this conversation saved that job ID.

When you send the next message, the server loads that finished look **before Claude starts thinking**. This happens on every live send for that chat, including a later caption request and a later new-look request.

### What the server does before Claude runs

1. Confirms this chat belongs to you.
2. Reads the job ID saved on this chat.
3. Loads that generation and confirms it belongs to you.
4. Treats the look as finished only when the job is completed and the output image is actually there.
5. Looks up the model name from the saved model. `diego` becomes **Diego**. If the model reference is missing, the name is **Unknown**.
6. Looks up the garment names for this same job.
7. Builds one finished-look record.

That record is the contract:

- Job ID
- Status: completed
- Model: Diego
- Top: Red Nike jacket
- Bottom: Sea blue Jeans
- Image: ready

The backend also keeps the front image URL, and the back image URL if one exists. Caption writing can load the picture by job ID. Claude is not given those URLs in the attach step. The prompt only says **Image: Ready**. Claude can still tell that Diego wore the look. That model name stays in the agent’s finished-look record.

### How the clothes are named

The generation row currently stores the garment photo locations. It does not store catalog item IDs. This step adds no new database columns.

The server first finds the saved tool turn that started or checked this same job ID. If that turn cannot be found, it uses the latest start-look turn in this chat.

Then each garment name is resolved in this order:

1. Catalog ID saved on that start-look turn, from `topItemId` or `bottomItemId`
2. If that catalog item is missing, recover the item ID from the stable catalog storage path, such as `{seller}/catalog/{itemId}.jpg`
3. Look up that catalog item for this seller and use its current name
4. If that fails, use the find-tool name from the same turn that started this job
5. If that also fails, leave the garment unknown

It matches the stable path or item ID. It does not borrow clothes from another chat. A catalog photo stored under another seller’s folder is ignored.

If the top cannot be named, Claude is told `Top: Unknown`.

### The four job states Claude can receive

- **Completed, with an output image:** Claude gets the full finished-look record. The shorter “this chat has completed job ID” note is left out, because the finished-look section already carries the job ID.
- **Still processing:** Claude gets the existing “this job is in progress” note
- **Failed:** Claude is told not to reuse that job
- **No job:** Claude gets no finished-look section

A row marked completed with no output image is not treated as ready. If no finished look exists, the prompt leaves that section out.

If a finished look is already attached and you then ask for a different model or different clothes, Claude still sees that finished look on this turn. The finished-look rules tell it to follow the normal generation workflow for a different look. After the new job starts, that new job ID becomes the one saved on the chat.

---

## 7. What Claude receives on the caption turn

You send: `Create a caption`

The server rebuilds earlier Claude history first, then saves this new sentence, then loads the finished look, then starts Claude.

Claude receives:

1. The same standing instructions, including Conversation State.
2. The same toolbox.
3. The rebuilt chat history. For the Diego chat, after the look has finished, those words include:
   - You: `Dress Diego in the sea blue jeans and red nike jacket`
   - Push: `The look has finished. Job ID: ...`
   - You: `Create a caption`
4. The finished-look section, because this chat now owns a completed look:

```text
## Current Conversation's Finished Look

The following information describes the most recent completed On-Model generation attached to this conversation.

Job ID: ...
Status: completed
Model: Diego
Top: Red Nike jacket
Bottom: Sea blue Jeans
Image: Ready
```

The instructions on that section tell Claude:

- This look has already been generated.
- Do not start another On-Model generation simply because the seller asks for a caption.
- When working with this look, use its job ID.
- Use the model and garment names provided here.
- Do not invent or guess garment names.
- If the seller requests a different look, follow the normal generation workflow.

There are two different kinds of information:

- **Saved conversation** is the historical record the seller sees. The saved assistant line can still be `The on-model image is being created.`
- **Claude history** is a reconstructed view of what actually happened. After the look finishes, that look turn tells Claude the look has finished and includes that turn's job ID.

The finished-look section still describes the current completed job. Claude already knows the look exists before it chooses tools. It can use this job ID.

Claude still does not get the update rows themselves. The rows such as **Diego selected** stay on the chat for you. Claude is given the finished-look record instead.

The standing instructions also tell Claude to call `generate_caption` only after `get_generation_status` returns completed. On this caption turn, a normal path is: check the finished job, then write the caption with that job ID.

---

## 8. Write the caption from the finished look

A caption request uses the finished look already attached to this chat. Asking for a caption already means the seller is ready to post.

The caption is for a buyer. Someone scrolling Instagram needs to hear about the clothes they can buy. They do not need the model’s name, and they do not need the project name PakPush uses so you can find the job in Library.

### What the live caption path does today

The caption tool receives the job ID. It loads the finished look, then asks the caption model to write one caption.

The caption model receives:

- The finished image
- Catalog garment names such as **Red Nike jacket** and **Sea blue Jeans**

The caption model does not receive Diego or an internal project name.

### How this step is meant to work, end to end

**1. The look is already finished**

You asked: `Dress Diego in the sea blue jeans and red nike jacket`

The chat saved that job. The finished look can already load:

- Model: Diego
- Top: Red Nike jacket
- Bottom: Sea blue Jeans
- Image: ready

Claude still sees that full record, including Diego. The caption writer is a different reader.

**2. You ask for a caption**

You send: `Create a caption`

Claude uses the finished job ID. The server does not treat that ID as proof of ownership. It checks that the job belongs to you. A job from another seller is rejected.

**3. The server loads the same finished look**

The job ID is resolved through one shared finished-look loader. That loader checks that the job is completed, that the picture is ready, and that the job belongs to this seller. It names the clothes the same way step 1 does.

There is one naming path. Caption writing does not invent a second catalog matcher.

The chat loader can still fill a missing name from that chat’s tool results. It cannot overwrite a reliable catalog name from the generation.

**4. The caption writer gets two different kinds of information**

The picture is the visual source. It shows what the outfit looks like.

The catalog names are the product source. They tell the caption writer which clothes to promote.

If both garments are identified, the caption instructions look like this:

```text
Promote these catalog garments from the finished look:
Red Nike jacket, Sea blue Jeans.

Use the exact garment names provided when referring to
the products being promoted. The finished image is the
visual reference.

Do not invent, rename, or substitute garment names.
```

If only the jacket can be named:

```text
Promote this catalog garment from the finished look:
Red Nike jacket.

Use the exact garment name provided. Do not invent
or guess the name of the other garment.
```

The caption writer does not get:

- Diego
- `Project Name`
- `Summer Collection`
- `top, bottom` as product names
- `Unknown`

If a garment name is missing, that name is left out. The caption writer is not asked to guess it.

The finished image URL stays on the caption request. The new garment instructions sit beside the picture. They do not replace it.

**5. The caption is written for a buyer**

A useful caption talks about the clothes someone can buy, such as the red Nike jacket and sea blue jeans. It does not mention Diego. It does not mention your internal project.

Caption instructions have a 500-character limit. The text is kept short. A real product name is not silently cut off. If the instructions would go over 500 characters, the caption request fails with a clear error.

The project name stays out of caption context for Library captions too. A project name should appear in a caption only if you later ask to promote that collection.

### What you get back

The successful `generate_caption` result is the source of truth: job ID, caption, and image URL. The server saves **Caption written**, even if Claude writes a longer reply. The chat shows **Caption written** and **open push sheet to prepare content**. The sheet stays closed until the seller clicks that link.

The sheet then opens with that photo and caption. Opening it does not create a draft. Closing still uses save draft, discard, or keep editing.

If you later save that sheet, Push remembers the draft on that caption. Clicking **open push sheet to prepare content** again restores the saved draft. The sheet stays clean until you change something. A later Save updates that same draft. Discarding later edits leaves the last saved draft as it was. If nothing changed after reopen, Close just closes.

If you already posted that look, reopen still loads the original photo and caption. The sheet shows **Last post** and **Post again**. A finished post is not unsaved work. Close with no edits just closes. If you change something after posting, Close asks to save those new edits. A successful post deletes that caption's draft. A failed or partial post keeps it. If a stored draft is gone, reopen falls back to the original caption.

---

## 9. What happens if you ask for a caption, a post, or a draft

A caption, post, or draft ask uses the finished look, writes one caption, and stops. Claude is told not to list channels or prepare a draft on that turn. If a caption succeeds, the server also refuses to treat that turn as the old draft workflow.

Push still never posts. The seller clicks the sheet link, reviews the photo and caption, chooses channels, and decides whether to post.

`prepare_post_draft` stays in the toolbox. This caption path does not use it.

---

## 10. What a later message knows

After the look and caption exist, the next message knows:

- this look finished
- this caption was written
- this photo belongs to the sheet
- each caption still belongs to its own generation job

The saved conversation stays the historical record. Claude history is rebuilt from each earlier turn's own tool rows and that turn's job status. `active_job_id` still describes the current look. It is not used to rebuild older turns.

A completed look turn tells Claude the look has finished and includes that turn's job ID. A successful caption turn includes **Caption written**, the caption text from that `generate_caption` result, the associated job, and that the photo is available in the post sheet.

If the seller later generates another look, an older caption still belongs to its original job. If the seller asks to make that caption shorter, Claude revises the caption. That request does not start another image generation.

The visible chat rows stay as they are. The database keeps the original saved text.

---

## If the happy path cannot happen

If `red nike jacket` is missing from the catalog, the find returns **No match for red nike jacket**. Claude should say so in one short sentence and ask what to use instead. No picture starts.

If more than one garment fits those words, the find returns those names, without IDs. Claude asks which one, naming only those matches.

If you send only `Dress Amani`, clothes are missing. Claude finds Amani, then asks only: **What clothes do you want Amani to wear?**

If generation fails, the wait row says **On-model image failed**, and a later look request starts a new job.

If a catalog or model lookup itself fails, the row says **Failed**.

---

## What is built, and what is current work

The next live message in the same chat now receives the finished-look record, when that look is completed and the picture is ready.

The finished-look tests and the prompt tests pass for this path.

Caption writing now uses that finished look. A caption request prepares the post sheet and waits for the seller to click the link.

These parts stay later:

- rewriting old chat text in the database
- database columns

The connected posting path is:

1. The finished look stays attached to the chat. This is built.
2. Caption writing uses that finished look. This is built.
3. `Create a caption` follows the posting path. This is built.
4. The chat reply after the caption stays simple: **Caption written**. This is built.
5. The Push sheet receives the photo and the caption, and opens only when you click the link. This is built.
6. Later messages in the same chat remember the finished look and the caption. This is built.
7. Reopening a caption sheet restores the saved draft or the already-posted state. This is built.
8. Deleting a chat removes that chat and its messages only. Drafts, posts, Library images, and catalog products stay.

---

## Deleting a chat

You can delete a saved chat from the Push sidebar. Delete removes that conversation and its messages. It does not delete a draft saved from that chat, a post made from that look, the generated image in Library, or a catalog product. A look that is still generating keeps running, and the finished image still lands in Library.

After the chat is gone, the **open push sheet to prepare content** link for that conversation is gone with it. The draft is still on the Drafts page. The look is still in Library. The post is still in Media Posts.

---

## Where this lives in the app

Push is part of the signed-in app, not a Home-only panel. The shared `(app)` layout keeps the same Push dock mounted while the seller moves between Home, Catalog, Library, and the other sidebar pages. Opening Push stays on the current page. The Push button keeps its usual background. Its glowing ring is brown, and the blue patch on the Push button pakpush logo is brown. While Push is open, the header and sidebar glow, the blue side of the header pakpush logo, the active page, the selected chat, the Upgrade button, and the scrollbar use the same brown as the Push background. Links and checks in the chat stay blue. Studio tools such as On-model and Flat lay do not show Push. Landing, sign-in, and sign-up do not show Push.

Use these files when the behavior changes and this record needs an update.

- Signed-in Push dock: `app/(app)/layout.tsx`, `components/layout/app-shell.tsx`, and `features/apps/components/push-dock.tsx`

- Chat send and save: `services/agent/send-agent-chat.service.ts`
- Chat delete: `services/agent/agent-conversation.service.ts`
- Claude history rebuild: `services/agent/claude-history.service.ts`
- Claude loop: `services/agent/run-seller-agent.service.ts`
- Standing instructions and finished-look prompt: `services/agent/seller-agent-prompt.ts`
- Finished-look lookup: `services/agent/finished-look.service.ts`
- Tools: `services/agent/seller-agent-tools.ts` and `services/agent/on-model-agent.service.ts`
- Caption writing: `services/agent/on-model-agent.service.ts`, `services/captions/`, and `services/captions/resolve-caption-context.ts`
- Caption sheet lookup: `services/agent/agent-caption-sheet.service.ts`
- Chat waiting and look-only stop: `hooks/apps/use-agent-chat.ts`
- Update rows and hidden wait sentence: `lib/agent/tool-cards.ts` and `features/apps/lib/agent-task-cards.ts`
- Leftover continue route: `services/agent/continue-agent-chat.service.ts`

When a later fix lands, update the matching section above so this file still describes how the agent actually works.
