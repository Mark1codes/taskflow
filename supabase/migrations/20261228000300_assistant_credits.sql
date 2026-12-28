-- Counters are independent of chat history. Only the authenticated API server
-- can read or modify them, using the user ID verified by Supabase Auth.
create table if not exists public.ai_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  assistant_reset_at timestamptz,
  assistant_used integer not null default 0,
  suggestion_input bigint not null default 0 check (suggestion_input >= 0),
  suggestion_output bigint not null default 0 check (suggestion_output >= 0)
);
-- Upgrade existing accounts without resetting usage or their active windows.
alter table public.ai_usage drop constraint if exists ai_usage_assistant_used_check;
alter table public.ai_usage add constraint ai_usage_assistant_used_check
  check (assistant_used between 0 and 8);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from public, anon, authenticated;
grant select, insert, update on public.ai_usage to service_role;

create or replace function public.ai_usage_action(
  account_id uuid, action_name text, window_end timestamptz default null,
  input_count integer default null, output_count integer default null
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  credit_limit constant integer := 8;
  usage_row public.ai_usage;
  allowed boolean := true;
  current_time_utc timestamptz;
begin
  insert into public.ai_usage (user_id) values (account_id)
    on conflict (user_id) do nothing;
  -- Serialize reservations across tabs and server instances.
  select * into strict usage_row from public.ai_usage
    where user_id = account_id for update;
  current_time_utc := clock_timestamp();
  if usage_row.assistant_reset_at <= current_time_utc then
    usage_row.assistant_used := 0;
    usage_row.assistant_reset_at := null;
  end if;

  case action_name
    when 'reserve' then
      allowed := usage_row.assistant_used < credit_limit;
      if allowed then
        usage_row.assistant_reset_at := coalesce(usage_row.assistant_reset_at, current_time_utc + interval '24 hours');
        usage_row.assistant_used := usage_row.assistant_used + 1;
      end if;
    when 'refund' then
      if window_end = usage_row.assistant_reset_at and usage_row.assistant_used > 0 then
        usage_row.assistant_used := usage_row.assistant_used - 1;
        if usage_row.assistant_used = 0 then usage_row.assistant_reset_at := null; end if;
      end if;
    when 'suggestions' then
      if input_count is null or output_count is null or input_count < 0 or output_count < 0 then
        raise exception 'Invalid token counts';
      end if;
      update public.ai_usage set suggestion_input = suggestion_input + input_count,
        suggestion_output = suggestion_output + output_count where user_id = account_id;
    when 'status' then null;
    else raise exception 'Invalid usage action';
  end case;

  if action_name in ('reserve', 'refund') then
    update public.ai_usage set assistant_used = usage_row.assistant_used,
      assistant_reset_at = usage_row.assistant_reset_at where user_id = account_id;
  end if;
  return jsonb_build_object('allowed', allowed, 'limit', credit_limit,
    'remaining', credit_limit - usage_row.assistant_used,
    'resetAt', usage_row.assistant_reset_at);
end;
$$;
revoke execute on function public.ai_usage_action(uuid,text,timestamptz,integer,integer)
  from public, anon, authenticated;
grant execute on function public.ai_usage_action(uuid,text,timestamptz,integer,integer)
  to service_role;
