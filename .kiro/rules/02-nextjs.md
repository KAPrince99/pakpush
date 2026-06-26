Next.js App Router rules:

- Use Server Components by default.
- Use Client Components only when needed (interactivity, hooks, state).
- Never fetch data directly inside UI components.
- Prefer Server Actions over Route Handlers for internal mutations.

Rendering rules:

- Server Component → data fetching + layout
- Client Component → UI interactions only
