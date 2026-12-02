-- =====================================================================
-- 票務交流區 009：管理員看「我有意願」登記人數
--
--   * ticket_admin_interest_counts(p_event)：某活動每篇貼文收到的意願數（貼文卡片上顯示用）
--   * ticket_admin_interest_summary()：所有貼文的 暱稱／活動／類型／狀態／意願登記人數（管理頁彙整用）
-- 兩個函式都只回傳「人數」，不含登記者的暱稱與聯絡方式；非管理員呼叫會直接報錯。
-- 在 Supabase SQL Editor 貼上執行（可重複執行）。需先執行過 003、005、007。
-- =====================================================================

create or replace function public.ticket_admin_interest_counts(p_event text)
returns table (post_id uuid, n int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ticket_is_admin() then raise exception 'not admin'; end if;
  return query
    select i.post_id, count(*)::int
    from public.ticket_interests i
    join public.ticket_posts p on p.id = i.post_id
    where p.event = p_event
    group by i.post_id;
end $$;

create or replace function public.ticket_admin_interest_summary() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ticket_is_admin() then raise exception 'not admin'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'event', p.event, 'kind', p.kind, 'nickname', p.nickname,
      'status', p.status, 'hidden', p.hidden, 'created_at', p.created_at,
      'interests', (select count(*) from public.ticket_interests i where i.post_id = p.id)
    ) order by p.event, p.created_at desc)
    from public.ticket_posts p
  ), '[]'::jsonb);
end $$;

revoke all on function public.ticket_admin_interest_counts(text) from public, anon;
revoke all on function public.ticket_admin_interest_summary() from public, anon;
grant execute on function public.ticket_admin_interest_counts(text) to authenticated;
grant execute on function public.ticket_admin_interest_summary() to authenticated;
