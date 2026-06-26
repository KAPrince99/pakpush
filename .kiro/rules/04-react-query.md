React Query is the single source of truth for server state.

Rules:

- Never use useEffect for fetching data
- Never store server data in useState
- Every query must have a unique query key
- All mutations must invalidate or update cache

Responsibilities:

- caching
- syncing
- background refetching
- optimistic updates

Rule:
React Query = server state manager only
