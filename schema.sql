-- Create journal_entries table
create table journal_entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text
);

-- Create entry_blocks table (ordered content)
create table entry_blocks (
  id uuid default gen_random_uuid() primary key,
  entry_id uuid references journal_entries(id) on delete cascade not null,
  role text not null check (role in ('human', 'ai')),
  content text not null,
  metadata jsonb,
  order_index integer not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies
alter table journal_entries enable row level security;
alter table entry_blocks enable row level security;

create policy "Users can view own entries" on journal_entries
  for select using (auth.uid() = user_id);

create policy "Users can insert own entries" on journal_entries
  for insert with check (auth.uid() = user_id);

create policy "Users can update own entries" on journal_entries
  for update using (auth.uid() = user_id);

create policy "Users can delete own entries" on journal_entries
  for delete using (auth.uid() = user_id);

create policy "Users can view own blocks" on entry_blocks
  for select using (
    exists (
      select 1 from journal_entries
      where id = entry_blocks.entry_id
      and user_id = auth.uid()
    )
  );

create policy "Users can insert own blocks" on entry_blocks
  for insert with check (
    exists (
      select 1 from journal_entries
      where id = entry_blocks.entry_id
      and user_id = auth.uid()
    )
  );
