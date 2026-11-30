-- =====================================================================
-- 票務交流區 007：聯絡方向反過來——「我有意願」
--
-- 新規則：
--   * 投稿者仍要填聯絡方式 contact，但只有「投稿者本人」和「管理員」看得到（其他人讀不到這個欄位）
--   * 想交換／購買的人在貼文卡片按「我有意願」，登記自己的暱稱與聯絡方式
--   * 意願登記只有「登記者本人」、「該貼文的投稿者」、「管理員」看得到；
--     投稿者自行決定要聯絡哪一位
-- 在 Supabase SQL Editor 貼上執行（可重複執行）。需先執行過 002、003、005。
-- =====================================================================

-- ---------- 1. contact 欄位不再開放給一般登入者 ----------
revoke select on public.ticket_posts from authenticated;
grant select (id, user_id, event, kind, nickname, session, seat, platform, want_session, want_seat, want_platform, qty, note, status, hidden, created_at, updated_at)
  on public.ticket_posts to authenticated;

-- 投稿者讀自己貼文的聯絡方式（修改投稿時要帶回表單）
create or replace function public.ticket_my_contacts() returns table (id uuid, contact text)
language sql stable security definer set search_path = public as $$
  select p.id, p.contact from public.ticket_posts p where p.user_id = auth.uid();
$$;
revoke all on function public.ticket_my_contacts() from public, anon;
grant execute on function public.ticket_my_contacts() to authenticated;

-- ---------- 2. 意願登記 ----------
create table if not exists public.ticket_interests (
  id         uuid        primary key default gen_random_uuid(),
  post_id    uuid        not null references public.ticket_posts (id) on delete cascade,
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  nickname   text        not null check (char_length(nickname) between 1 and 24),
  contact    text        not null check (char_length(contact) between 1 and 100),
  message    text        not null default '' check (char_length(message) <= 100),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create index if not exists ticket_interests_post_idx on public.ticket_interests (post_id);
create index if not exists ticket_interests_user_idx on public.ticket_interests (user_id);

alter table public.ticket_interests enable row level security;
revoke all on public.ticket_interests from anon, authenticated;
grant select on public.ticket_interests to authenticated;
grant insert (post_id, nickname, contact, message) on public.ticket_interests to authenticated;
grant delete on public.ticket_interests to authenticated;

drop policy if exists ticket_interests_select on public.ticket_interests;
drop policy if exists ticket_interests_insert on public.ticket_interests;
drop policy if exists ticket_interests_delete on public.ticket_interests;

-- 看得到的人：登記者本人、貼文的投稿者、管理員
create policy ticket_interests_select on public.ticket_interests for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.ticket_posts p where p.id = post_id and p.user_id = (select auth.uid()))
    or public.ticket_is_admin()
  );
-- 只能以自己的身分登記，不能登記自己的貼文
create policy ticket_interests_insert on public.ticket_interests for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not exists (select 1 from public.ticket_posts p where p.id = post_id and p.user_id = (select auth.uid()))
  );
-- 登記者可以撤回自己的意願
create policy ticket_interests_delete on public.ticket_interests for delete to authenticated
  using (user_id = (select auth.uid()));

-- 防洗版：每帳號每個活動最多同時登記 30 筆（只計進行中的貼文）；每篇貼文最多收 50 筆；已完成或被隱藏的貼文不能再登記
create or replace function public.ticket_interests_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  select status, hidden, event into p from public.ticket_posts where id = new.post_id;
  if not found or p.hidden or p.status <> 'open' then
    raise exception 'post not open';
  end if;
  -- 每帳號、每個活動最多 30 筆；只計算進行中（open）貼文上的登記，已完成的不佔額度
  if (select count(*) from public.ticket_interests i join public.ticket_posts q on q.id = i.post_id
      where i.user_id = new.user_id and q.event = p.event and q.status = 'open') >= 30 then
    raise exception 'interest limit reached (30)';
  end if;
  if (select count(*) from public.ticket_interests where post_id = new.post_id) >= 50 then
    raise exception 'post interest limit reached (50)';
  end if;
  return new;
end $$;
drop trigger if exists ticket_interests_guard_trg on public.ticket_interests;
create trigger ticket_interests_guard_trg before insert on public.ticket_interests
  for each row execute function public.ticket_interests_guard();

-- ---------- 3. 管理頁：被檢舉的貼文一併回傳意願登記 ----------
create or replace function public.ticket_admin_reports() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ticket_is_admin() then raise exception 'not admin'; end if;
  return coalesce((
    select jsonb_agg(x order by (x->>'report_count')::int desc, x->>'last_report' desc)
    from (
      select jsonb_build_object(
        'id', p.id, 'event', p.event, 'kind', p.kind, 'nickname', p.nickname, 'session', p.session, 'seat', p.seat,
        'platform', p.platform, 'want_session', p.want_session, 'want_seat', p.want_seat, 'want_platform', p.want_platform, 'qty', p.qty, 'note', p.note, 'contact', p.contact, 'status', p.status, 'hidden', p.hidden,
        'created_at', p.created_at, 'report_count', count(r.id), 'last_report', max(r.created_at),
        'reports', jsonb_agg(jsonb_build_object('reason', r.reason, 'detail', r.detail, 'at', r.created_at) order by r.created_at),
        'interests', coalesce((
          select jsonb_agg(jsonb_build_object('nickname', i.nickname, 'contact', i.contact, 'message', i.message, 'at', i.created_at) order by i.created_at)
          from public.ticket_interests i where i.post_id = p.id), '[]'::jsonb)
      ) as x
      from public.ticket_posts p join public.ticket_reports r on r.post_id = p.id
      group by p.id
    ) s
  ), '[]'::jsonb);
end $$;
