-- =====================================================================
-- 票務交流區 008：管理頁「票況彙整」用的函式 ticket_admin_summary()
--
-- 只回傳「進行中（open）且未被隱藏」貼文的統計：依 活動 / 類型 / 票種條件 分組後的篇數與張數。
-- 不含暱稱、聯絡方式、備註、使用者 id，所以彙整結果可以直接對外提供。
-- 需先執行過 003、005。可重複執行。
-- =====================================================================
create or replace function public.ticket_admin_summary() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ticket_is_admin() then raise exception 'not admin'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'event', event, 'kind', kind,
      'session', session, 'seat', seat, 'platform', platform,
      'want_session', want_session, 'want_seat', want_seat, 'want_platform', want_platform,
      'posts', posts, 'qty', qty))
    from (
      select event, kind, session, seat, platform, want_session, want_seat, want_platform,
             count(*) as posts, sum(qty)::int as qty
      from public.ticket_posts
      where status = 'open' and not hidden
      group by event, kind, session, seat, platform, want_session, want_seat, want_platform
    ) s
  ), '[]'::jsonb);
end $$;

revoke all on function public.ticket_admin_summary() from public, anon;
grant execute on function public.ticket_admin_summary() to authenticated;
