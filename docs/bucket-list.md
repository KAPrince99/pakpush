# Bucket list

Later work. Current behavior stays until an item is picked up.

- Instagram Reels (and video) in the post sheet. Feed posts and Stories are supported; Reels stay out until we have video.
- Wire First Comment and Collaborators in the post sheet (UI shows Coming soon; not sent to Buffer yet).
- Wire Choose Music in the post sheet caption bar (music icon shell exists beside emoji; disabled).
- **AI captions for Prepare Content** — deferred until Phases 3–6 (platform captions, previews, drafts, schedule) are done. Full parked plan: [ai-caption-parked.md](ai-caption-parked.md).
- **Buffer channel brand icons** — list every social network Buffer supports, then add a colored brand logo for each `service` so any newly connected channel gets the right icon automatically (unknown services currently fall back to a gray generic icon).

## Credits (after Phase 1–2)

Phase 1 (reserve/settle/outbox) and Phase 2 (partial-success UX + ledger adjustments/refunds) are done. Still later:

1. **Free ↔ Pro policy polish** — clearer upgrade/downgrade and period-boundary behavior.
2. **Timeout / usable-output rules** — when a timed-out job still produced a usable image, keep it and charge only that slot.
3. **Insufficient-credits UX** — clearer studio blocking, copy, and upgrade path when Free balance is too low.
4. **Ops reconcile dashboard** — visibility into pending outbox, failed settles, and manual adjust/refund actions (service path exists; no admin UI yet).

## Brand (later)

Strong V1 (modal house defaults: studio background preset + house model) is separate. Still later:

- Custom photo backgrounds for On-Model (and Flat Lay if useful) once real plates are added
- Brand scene / reference library for Image Reference
- Brand voice / caption tone defaults
- Logo / product-mark preservation rules beyond prompts
- Approved model subset / brand models surfaced in studio pickers
- Default generation-note appendix across studios

Feature write-ups: [On-Model](on-model-feature.md) · [Flat Lay](flat-lay-feature.md)

## Flat Lay V2

Core V2 (any product + detection + category prompts + native 4:5) and multi-product Flat Lay (1–4 uploads, Separate / Combined, library batch cards) are implemented. End-to-end feature write-up: [flat-lay-feature.md](flat-lay-feature.md). Manual QA: [flat-lay-v2-qa.md](flat-lay-v2-qa.md).

### Still later

1. **Front + back in one run** — capture both product faces in a single Flat Lay job.

2. **Manual category override** — let the user correct a wrong auto-detection before generate.
3. **Extra studio polish** — richer progress, empty states, refine wiring for Flat Lay change prompts.
