-- Space -> Folder -> Bookmark, and the post-its of a Space (PRD section 3).
--
-- Two kinds of rows live in every table: a user's own (user_id set, is_demo false) and the Demo
-- Mode's preloaded ones (user_id null, is_demo true). The check on each table keeps a row from
-- being both or neither, so `is_demo` alone can decide what a visitor without a session reads.

create table public.spaces (
  id           uuid primary key default gen_random_uuid(),
  user_id      text default auth.uid() references auth."user" (id) on delete cascade,
  is_demo      boolean not null default false,
  name         text not null,
  slug         text not null,
  icon         text not null,
  color        text not null,
  is_default   boolean not null default false,
  is_public    boolean not null default false,
  sort_order   integer not null default 0,
  last_used_at timestamptz,
  created_at   timestamptz not null default now(),
  constraint spaces_owned_or_demo check (is_demo = (user_id is null)),
  -- NULLS NOT DISTINCT so the demo rows, which share a null owner, keep unique slugs too.
  constraint spaces_slug_unique_per_owner unique nulls not distinct (user_id, slug)
);

-- One "General" Space for each owner, and one among the demo rows.
create unique index spaces_one_default_per_owner
  on public.spaces (user_id) nulls not distinct
  where is_default;

create table public.folders (
  id               uuid primary key default gen_random_uuid(),
  user_id          text default auth.uid() references auth."user" (id) on delete cascade,
  is_demo          boolean not null default false,
  space_id         uuid not null references public.spaces (id) on delete cascade,
  parent_folder_id uuid,
  name             text not null,
  icon             text not null,
  color            text not null,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  constraint folders_owned_or_demo check (is_demo = (user_id is null)),
  -- The target of the two foreign keys below, which carry the Space along with the folder.
  constraint folders_id_space_unique unique (id, space_id),
  -- A subfolder lives in its parent's Space, and is deleted with its parent.
  constraint folders_parent_in_same_space
    foreign key (parent_folder_id, space_id) references public.folders (id, space_id) on delete cascade
);

create index folders_user_idx on public.folders (user_id);
create index folders_space_idx on public.folders (space_id);
create index folders_parent_idx on public.folders (parent_folder_id, space_id);

create table public.bookmarks (
  id             uuid primary key default gen_random_uuid(),
  user_id        text default auth.uid() references auth."user" (id) on delete cascade,
  is_demo        boolean not null default false,
  space_id       uuid not null references public.spaces (id) on delete cascade,
  folder_id      uuid,
  url            text not null,
  title          text not null,
  favicon_url    text,
  user_note      text,
  ai_summary     text,
  tags           text[] not null default '{}',
  -- Amazon Titan Text Embeddings V2 at its default dimension (ADR-0003).
  embedding      extensions.vector(1024),
  open_count     integer not null default 0,
  last_opened_at timestamptz,
  snoozed_until  timestamptz,
  is_archived    boolean not null default false,
  created_at     timestamptz not null default now(),
  constraint bookmarks_owned_or_demo check (is_demo = (user_id is null)),
  -- A bookmark's folder is in the bookmark's Space. Deleting the folder never deletes the
  -- bookmark: only folder_id is cleared, which leaves it at the root of the Space.
  constraint bookmarks_folder_in_same_space
    foreign key (folder_id, space_id) references public.folders (id, space_id) on delete set null (folder_id)
);

create index bookmarks_user_idx on public.bookmarks (user_id);
create index bookmarks_space_idx on public.bookmarks (space_id);
create index bookmarks_folder_idx on public.bookmarks (folder_id, space_id);

create table public.notes (
  id           uuid primary key default gen_random_uuid(),
  user_id      text default auth.uid() references auth."user" (id) on delete cascade,
  is_demo      boolean not null default false,
  space_id     uuid not null references public.spaces (id) on delete cascade,
  content      text not null,
  color        text not null,
  is_completed boolean not null default false,
  created_at   timestamptz not null default now(),
  constraint notes_owned_or_demo check (is_demo = (user_id is null))
);

create index notes_user_idx on public.notes (user_id);
create index notes_space_idx on public.notes (space_id);

alter table public.spaces enable row level security;
alter table public.folders enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notes enable row level security;

-- A visitor without a session reads the demo rows and writes nothing. What they change in Demo
-- Mode stays in their browser (PRD 4.1).
grant select on public.spaces, public.folders, public.bookmarks, public.notes to anon;

create policy "spaces_demo_read" on public.spaces for select to anon using (is_demo);
create policy "folders_demo_read" on public.folders for select to anon using (is_demo);
create policy "bookmarks_demo_read" on public.bookmarks for select to anon using (is_demo);
create policy "notes_demo_read" on public.notes for select to anon using (is_demo);

-- A signed-in user does everything with their own rows and sees no one else's, the demo rows
-- included.
grant select, insert, update, delete
  on public.spaces, public.folders, public.bookmarks, public.notes to authenticated;

create policy "spaces_select_own" on public.spaces for select to authenticated
  using (user_id = (select auth.uid()));
create policy "spaces_insert_own" on public.spaces for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "spaces_update_own" on public.spaces for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "spaces_delete_own" on public.spaces for delete to authenticated
  using (user_id = (select auth.uid()));

-- For what lives inside a Space, owning the row is not enough: the Space must be the caller's too.
-- The subquery reads public.spaces under the caller's own policies, so another user's Space is
-- not found.
create policy "folders_select_own" on public.folders for select to authenticated
  using (user_id = (select auth.uid()));
create policy "folders_insert_own" on public.folders for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.spaces s where s.id = folders.space_id)
  );
create policy "folders_update_own" on public.folders for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.spaces s where s.id = folders.space_id)
  );
create policy "folders_delete_own" on public.folders for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "bookmarks_select_own" on public.bookmarks for select to authenticated
  using (user_id = (select auth.uid()));
create policy "bookmarks_insert_own" on public.bookmarks for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.spaces s where s.id = bookmarks.space_id)
  );
create policy "bookmarks_update_own" on public.bookmarks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.spaces s where s.id = bookmarks.space_id)
  );
create policy "bookmarks_delete_own" on public.bookmarks for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "notes_select_own" on public.notes for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notes_insert_own" on public.notes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.spaces s where s.id = notes.space_id)
  );
create policy "notes_update_own" on public.notes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.spaces s where s.id = notes.space_id)
  );
create policy "notes_delete_own" on public.notes for delete to authenticated
  using (user_id = (select auth.uid()));
