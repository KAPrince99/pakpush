<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Pakstudios backend layering rule

Before changing backend code, read `docs/backend-layers.md` and follow it:
- Keep business logic in `services/*`.
- Keep `actions/*` and `app/api/*` as thin adapters over services.
- For new agent/external capabilities, use Route Handlers and shared services.
