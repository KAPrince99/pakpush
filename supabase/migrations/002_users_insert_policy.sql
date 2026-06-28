-- Allow authenticated users to create their own row on first sign-in sync
create policy "users_insert_own"
  on public.users for insert
  with check (clerk_id = auth.jwt() ->> 'sub');
