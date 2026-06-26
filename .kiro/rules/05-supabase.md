Supabase rules:

- Never call Supabase directly in components or hooks
- Only access Supabase inside service layer
- Always use selective queries (no SELECT \*)
- Always respect Row Level Security (RLS)
- Never bypass auth rules

Structure:
service → supabase → database
