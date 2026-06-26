Architecture must be feature-first and strictly layered.

Structure:

- features/ → business modules
- components/ → shared UI
- hooks/ → reusable client logic
- actions/ → server actions (mutations only)
- services/ → database/business logic
- lib/ → utilities
- types/ → shared types
- schemas/ → Zod schemas

Rules:

- UI never contains business logic.
- Business logic never lives in components.
- Database access only in services.
- Server Actions call services only.
- Never bypass architecture layers.
