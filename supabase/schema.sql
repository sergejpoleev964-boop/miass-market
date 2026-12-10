-- Миасс Маркет: выполните этот файл целиком в Supabase → SQL Editor

create extension if not exists pgcrypto;

-- ---------- Объявления ----------
create table public.listings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 120),
  price       numeric check (price is null or price >= 0),
  city        text not null default 'Миасс',
  category    text not null,
  sub         text not null default 'Разное',
  created_at  timestamptz not null default now()
);

-- ---------- Сообщения ----------
-- Диалог = (listing_id, buyer_id). Продавец = listings.user_id.
create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.listings(id) on delete cascade,
  buyer_id    uuid not null references auth.users(id) on delete cascade,
  sender_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text        text not null check (char_length(text) between 1 and 2000),
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

create index messages_listing_buyer_idx on public.messages (listing_id, buyer_id, created_at);
create index listings_created_idx on public.listings (created_at desc);

-- ---------- RLS ----------
alter table public.listings enable row level security;
alter table public.messages enable row level security;

-- Объявления видят все, создаёт и удаляет только владелец
create policy "listings_select_all" on public.listings
  for select using (true);
create policy "listings_insert_own" on public.listings
  for insert to authenticated with check (auth.uid() = user_id);
create policy "listings_update_own" on public.listings
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "listings_delete_own" on public.listings
  for delete to authenticated using (auth.uid() = user_id);

-- Сообщения видят только покупатель и продавец объявления
create policy "messages_select_participants" on public.messages
  for select to authenticated using (
    auth.uid() = buyer_id
    or auth.uid() = (select l.user_id from public.listings l where l.id = listing_id)
  );

-- Писать можно только от своего имени: покупатель — в свой диалог (не в своё объявление),
-- продавец — в любой диалог по своему объявлению
create policy "messages_insert_participants" on public.messages
  for insert to authenticated with check (
    sender_id = auth.uid()
    and (
      (buyer_id = auth.uid()
        and auth.uid() <> (select l.user_id from public.listings l where l.id = listing_id))
      or auth.uid() = (select l.user_id from public.listings l where l.id = listing_id)
    )
  );

-- Отметка «прочитано» только через функцию (менять текст сообщений нельзя)
create or replace function public.mark_read(p_listing uuid, p_buyer uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.messages m
     set read = true
   where m.listing_id = p_listing
     and m.buyer_id = p_buyer
     and m.sender_id <> auth.uid()
     and m.read = false
     and (
       auth.uid() = p_buyer
       or auth.uid() = (select l.user_id from public.listings l where l.id = p_listing)
     );
$$;
revoke all on function public.mark_read(uuid, uuid) from public, anon;
grant execute on function public.mark_read(uuid, uuid) to authenticated;

-- ---------- Realtime ----------
alter publication supabase_realtime add table public.listings;
alter publication supabase_realtime add table public.messages;
