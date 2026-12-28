-- ============================================================================
-- Колода — начальная схема БД (Supabase / PostgreSQL)
--
-- Как применить:
--   Вариант А (веб): Supabase Dashboard → SQL Editor → New query →
--     вставь весь этот файл → Run.
--   Вариант Б (CLI): supabase db push  (файл лежит в supabase/migrations/).
--
-- Что внутри: таблицы, индексы, триггеры агрегатов (SECURITY DEFINER),
-- политики RLS, публикация Realtime, бакет Storage для обложек.
-- ============================================================================

create extension if not exists pgcrypto;

-- ─────────────────────────────── Таблицы ───────────────────────────────────

create table if not exists public.decks (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  -- author_id может быть NULL только у сид-колод (вставляются service-role в обход
  -- RLS). Клиентские вставки всё равно обязаны иметь author_id = auth.uid() (RLS).
  author_id   uuid default auth.uid() references auth.users (id) on delete cascade,
  title       text not null,
  description text not null default '',
  cover_url   text,
  cover_tone  text not null default '#dedbd7',
  result_kind text not null check (result_kind in ('comparison', 'personality')),
  status      text not null default 'published' check (status in ('draft', 'published', 'removed')),
  created_at  timestamptz not null default now()
);

create table if not exists public.result_types (
  id          uuid primary key default gen_random_uuid(),
  deck_id     uuid not null references public.decks (id) on delete cascade,
  position    int not null default 0,
  title       text not null,
  description text not null default '',
  image_url   text,
  tone        text
);

create table if not exists public.cards (
  id             uuid primary key default gen_random_uuid(),
  deck_id        uuid not null references public.decks (id) on delete cascade,
  position       int not null default 0,
  text           text not null check (char_length(text) <= 120),
  image_url      text,
  tone           text not null default '#dedbd7',
  result_type_id uuid references public.result_types (id) on delete set null,
  -- для составного внешнего ключа из answers (защита от подмены deck_id):
  unique (id, deck_id)
);

create table if not exists public.answers (
  id         uuid primary key default gen_random_uuid(),
  deck_id    uuid not null,
  card_id    uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  value      boolean not null,
  created_at timestamptz not null default now(),
  unique (card_id, user_id),
  foreign key (card_id, deck_id) references public.cards (id, deck_id) on delete cascade
);

create table if not exists public.plays (
  id          uuid primary key default gen_random_uuid(),
  deck_id     uuid not null references public.decks (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  result      jsonb,
  finished_at timestamptz not null default now(),
  unique (deck_id, user_id)
);

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  deck_id     uuid not null references public.decks (id) on delete cascade,
  reporter_id uuid default auth.uid(),
  reason      text,
  created_at  timestamptz not null default now()
);

-- Агрегаты (пишутся только триггерами; клиент их лишь читает).
create table if not exists public.card_stats (
  card_id   uuid primary key references public.cards (id) on delete cascade,
  deck_id   uuid not null references public.decks (id) on delete cascade,
  yes_count int not null default 0,
  no_count  int not null default 0
);

create table if not exists public.deck_stats (
  deck_id         uuid primary key references public.decks (id) on delete cascade,
  play_count      int not null default 0,
  completed_count int not null default 0
);

-- Индексы под частые выборки.
create index if not exists idx_cards_deck on public.cards (deck_id, position);
create index if not exists idx_result_types_deck on public.result_types (deck_id, position);
create index if not exists idx_answers_deck_user on public.answers (deck_id, user_id);
create index if not exists idx_card_stats_deck on public.card_stats (deck_id);
create index if not exists idx_decks_status_created on public.decks (status, created_at desc);

-- ──────────────────── Триггеры агрегатов (SECURITY DEFINER) ─────────────────
-- SECURITY DEFINER: выполняются с правами владельца (обходят RLS), поэтому
-- анонимный пользователь может обновлять агрегаты через ответы, но НЕ может
-- писать в card_stats/deck_stats напрямую.

-- Создание строки card_stats при добавлении карточки.
create or replace function public.fn_cards_init_stats()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into card_stats (card_id, deck_id, yes_count, no_count)
  values (new.id, new.deck_id, 0, 0)
  on conflict (card_id) do nothing;
  return new;
end $$;

drop trigger if exists trg_cards_init_stats on public.cards;
create trigger trg_cards_init_stats
after insert on public.cards
for each row execute function public.fn_cards_init_stats();

-- Пересчёт card_stats при изменении ответов.
create or replace function public.fn_answers_stats()
returns trigger language plpgsql security definer set search_path = public as $$
declare dyes int := 0; dno int := 0;
begin
  if (tg_op = 'INSERT') then
    if new.value then dyes := 1; else dno := 1; end if;
    insert into card_stats (card_id, deck_id, yes_count, no_count)
    values (new.card_id, new.deck_id, dyes, dno)
    on conflict (card_id) do update
      set yes_count = card_stats.yes_count + dyes,
          no_count  = card_stats.no_count  + dno;
    return new;

  elsif (tg_op = 'UPDATE') then
    -- дельта только при реальной смене значения (upsert answers фиретит UPDATE)
    if new.value is distinct from old.value then
      if new.value then dyes := 1; dno := -1; else dyes := -1; dno := 1; end if;
      update card_stats
        set yes_count = greatest(0, yes_count + dyes),
            no_count  = greatest(0, no_count  + dno)
        where card_id = new.card_id;
    end if;
    return new;

  elsif (tg_op = 'DELETE') then
    if old.value then dyes := -1; else dno := -1; end if;
    update card_stats
      set yes_count = greatest(0, yes_count + dyes),
          no_count  = greatest(0, no_count  + dno)
      where card_id = old.card_id;
    return old;
  end if;
  return null;
end $$;

drop trigger if exists trg_answers_stats on public.answers;
create trigger trg_answers_stats
after insert or update or delete on public.answers
for each row execute function public.fn_answers_stats();

-- Пересчёт deck_stats при прохождениях.
create or replace function public.fn_plays_stats()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'INSERT') then
    insert into deck_stats (deck_id, play_count, completed_count)
    values (new.deck_id, 1, 1)
    on conflict (deck_id) do update
      set play_count = deck_stats.play_count + 1,
          completed_count = deck_stats.completed_count + 1;
    return new;
  elsif (tg_op = 'DELETE') then
    update deck_stats
      set play_count = greatest(0, play_count - 1),
          completed_count = greatest(0, completed_count - 1)
      where deck_id = old.deck_id;
    return old;
  end if;
  return null;
end $$;

drop trigger if exists trg_plays_stats on public.plays;
create trigger trg_plays_stats
after insert or delete on public.plays
for each row execute function public.fn_plays_stats();

-- ─────────────────────────────── RLS ───────────────────────────────────────
alter table public.decks        enable row level security;
alter table public.cards        enable row level security;
alter table public.result_types enable row level security;
alter table public.answers      enable row level security;
alter table public.plays        enable row level security;
alter table public.reports      enable row level security;
alter table public.card_stats   enable row level security;
alter table public.deck_stats   enable row level security;

-- decks: читать опубликованные или свои; писать/менять — только автор.
create policy decks_select on public.decks for select
  using (status = 'published' or author_id = auth.uid());
create policy decks_insert on public.decks for insert
  with check (author_id = auth.uid());
create policy decks_update on public.decks for update
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy decks_delete on public.decks for delete
  using (author_id = auth.uid());

-- cards: видимость через родительскую колоду; запись — автор колоды.
create policy cards_select on public.cards for select
  using (exists (select 1 from public.decks d
                 where d.id = cards.deck_id
                   and (d.status = 'published' or d.author_id = auth.uid())));
create policy cards_write on public.cards for all
  using (exists (select 1 from public.decks d where d.id = cards.deck_id and d.author_id = auth.uid()))
  with check (exists (select 1 from public.decks d where d.id = cards.deck_id and d.author_id = auth.uid()));

-- result_types: аналогично cards.
create policy rt_select on public.result_types for select
  using (exists (select 1 from public.decks d
                 where d.id = result_types.deck_id
                   and (d.status = 'published' or d.author_id = auth.uid())));
create policy rt_write on public.result_types for all
  using (exists (select 1 from public.decks d where d.id = result_types.deck_id and d.author_id = auth.uid()))
  with check (exists (select 1 from public.decks d where d.id = result_types.deck_id and d.author_id = auth.uid()));

-- answers: только свои (чужие ответы не видит никто, включая автора колоды).
create policy answers_select on public.answers for select
  using (user_id = auth.uid());
create policy answers_insert on public.answers for insert
  with check (user_id = auth.uid());
create policy answers_update on public.answers for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy answers_delete on public.answers for delete
  using (user_id = auth.uid());

-- plays: только свои.
create policy plays_select on public.plays for select using (user_id = auth.uid());
create policy plays_insert on public.plays for insert with check (user_id = auth.uid());
create policy plays_update on public.plays for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy plays_delete on public.plays for delete using (user_id = auth.uid());

-- reports: создать может любой авторизованный; видит автор колоды.
create policy reports_insert on public.reports for insert
  with check (reporter_id = auth.uid());
create policy reports_select on public.reports for select
  using (exists (select 1 from public.decks d where d.id = reports.deck_id and d.author_id = auth.uid()));

-- Агрегаты: только чтение и только по видимости колоды. Запись — триггеры.
create policy card_stats_select on public.card_stats for select
  using (exists (select 1 from public.decks d
                 where d.id = card_stats.deck_id
                   and (d.status = 'published' or d.author_id = auth.uid())));
create policy deck_stats_select on public.deck_stats for select
  using (exists (select 1 from public.decks d
                 where d.id = deck_stats.deck_id
                   and (d.status = 'published' or d.author_id = auth.uid())));

-- ─────────────────────────── Права ролей ───────────────────────────────────
grant usage on schema public to anon, authenticated;
grant select on public.decks, public.cards, public.result_types,
                 public.card_stats, public.deck_stats to anon, authenticated;
grant select, insert, update, delete
  on public.decks, public.cards, public.result_types,
     public.answers, public.plays, public.reports to authenticated;

-- ─────────────────────────────── Realtime ──────────────────────────────────
alter table public.card_stats replica identity full;
alter table public.deck_stats replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.card_stats;
  exception when duplicate_object then null; end;
  begin
    alter publication supabase_realtime add table public.deck_stats;
  exception when duplicate_object then null; end;
end $$;

-- ─────────────────────────────── Storage ───────────────────────────────────
-- Публичный бакет для обложек/картинок. Читают все; пишет владелец в свою папку
-- (первый сегмент пути = его auth.uid()). Не забудь включить CORS для бакета,
-- если будешь генерить картинку результата из удалённых изображений.
insert into storage.buckets (id, name, public)
values ('deck-media', 'deck-media', true)
on conflict (id) do nothing;

create policy "deck-media read" on storage.objects for select
  using (bucket_id = 'deck-media');
create policy "deck-media insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'deck-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "deck-media update own" on storage.objects for update to authenticated
  using (bucket_id = 'deck-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "deck-media delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'deck-media' and (storage.foldername(name))[1] = auth.uid()::text);
