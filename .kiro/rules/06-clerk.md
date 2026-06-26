Clerk is the only authentication system.

Rules:

- Never manually manage auth state
- Never trust client-side user IDs
- Always validate user server-side in Server Actions
- Use Clerk middleware for route protection
