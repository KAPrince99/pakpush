SERVER ACTIONS ARE THE DEFAULT MUTATION LAYER.

Use Server Actions for:

- create
- update
- delete
- forms submission
- payments
- subscriptions

Rules:

- Server Actions must live in /actions (feature-based preferred)
- Must validate input using Zod
- Must check authentication (Clerk)
- Must call service layer (NO direct DB calls)
- Must NOT return raw DB responses

Structure:

Client UI
→ React Query mutation
→ Server Action
→ Service layer
→ Supabase
→ Database

Never use Route Handlers for internal app mutations.
