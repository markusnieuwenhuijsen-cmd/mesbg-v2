-- War Table: the database for accounts (Supabase). Paste the whole file in the SQL Editor of the project and press Run.
-- It can be run again without losing anything.

-- One row per thing that is kept: kind 'doc' (the saved battle, the saved armies, the army setup, the lessons, the NPC) or 'battle' (a page of the Book of Battles).
create table if not exists public.saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('doc', 'battle')),
  id text not null check (length(id) between 1 and 40),
  at bigint not null,
  data json check (data is null or octet_length(data::text) <= 3000000),
  primary key (user_id, kind, id)
);

-- A player can only reach his own rows; without signing in nobody reaches anything.
alter table public.saves enable row level security;
revoke all on public.saves from public, anon, authenticated;
grant select, insert, update, delete on public.saves to authenticated;
drop policy if exists "own rows" on public.saves;
create policy "own rows" on public.saves for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- No player can fill the database on his own.
create or replace function public.saves_limit() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.saves s where s.user_id = new.user_id) >= 3000 then
    raise exception 'this account is full';
  end if;
  return new;
end $$;
drop trigger if exists saves_limit on public.saves;
create trigger saves_limit before insert on public.saves for each row execute function public.saves_limit();

-- "Delete my account": removes the player who asks, and with him all his rows.
create or replace function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
