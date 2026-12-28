-- Preserve the difference between a calendar date and a timed deadline.
-- Null denotes older records where the UI must infer the original format.
alter table public.task add column due_date_only boolean;

-- Resolve the saved proposal once, under a row lock. The task and message
-- change commit together. Never accept a client-supplied owner or task payload.
create function public.resolve_task_proposal(message_key text, decision text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  msg public.ai_messages%rowtype;
  proposal jsonb;
  draft public.task%rowtype;
  created public.task%rowtype;
  account uuid := auth.uid();
  marker text := 'TASK_CREATE:';
begin
  if account is null or decision is null or decision not in ('confirm','dismiss') then
    raise exception 'Invalid proposal request';
  end if;
  select m.* into strict msg from public.ai_messages m
    join public.ai_sessions s on s.id = m.session_id
    where m.id::text = message_key and s.user_id = account and m.type = 'ai'
    for update of m;
  if strpos(msg.content, marker) = 0 then
    return jsonb_build_object('content', msg.content);
  end if;
  if decision = 'confirm' then
    proposal := substr(msg.content, strpos(msg.content, marker) + length(marker))::jsonb;
    if nullif(trim(proposal->>'title'), '') is null then raise exception 'Missing task title'; end if;
    -- Convert to the existing column types, including enum and date columns.
    draft := jsonb_populate_record(null::public.task, jsonb_build_object(
      'title', proposal->>'title', 'description', proposal->>'description',
      'category', coalesce(nullif(proposal->>'category',''), 'General'),
      'priority', coalesce(nullif(proposal->>'priority',''), 'medium'),
      'due_date', nullif(nullif(proposal->>'due_date','null'),'')
    ));
    insert into public.task (user_id, title, description, category, priority, status, due_date, due_date_only)
      values (account, draft.title, draft.description, draft.category, draft.priority, 'todo',
        draft.due_date, coalesce((proposal->>'due_date') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$', false))
      returning * into created;
  end if;
  update public.ai_messages set content = rtrim(split_part(msg.content, marker, 1)) ||
    case when decision = 'confirm' then E'\n\nTask created successfully!' else E'\n\nProposal dismissed.' end
    where id = msg.id returning content into msg.content;
  return jsonb_build_object('content', msg.content, 'task', case when decision = 'confirm' then to_jsonb(created) end);
end;
$$;
revoke execute on function public.resolve_task_proposal(text,text) from public, anon;
grant execute on function public.resolve_task_proposal(text,text) to authenticated;

-- Inherit the task ID type from the installed schema.
create table public.task_activity as select id as task_id from public.task with no data;
alter table public.task_activity
  alter column task_id set not null,
  add foreign key (task_id) references public.task(id) on delete cascade,
  add column id bigint generated always as identity primary key,
  add column actor_id uuid,
  add column title text not null,
  add column action text not null check (action in ('created','updated','focused','completed')),
  add column occurred_at timestamptz not null default now();
create index task_activity_time on public.task_activity (occurred_at desc, id desc);
create index task_activity_task on public.task_activity (task_id);
alter table public.task_activity enable row level security;
revoke all on public.task_activity from public, anon, authenticated;
grant select on public.task_activity to authenticated;
create policy read_task_history on public.task_activity for select to authenticated using (
  exists (select 1 from public.task t where t.id = task_activity.task_id and t.user_id = (select auth.uid()))
  or exists (select 1 from public.task_assignees a where a.task_id = task_activity.task_id
    and a.user_id = (select auth.uid()) and a.status = 'accepted')
);

insert into public.task_activity (task_id, actor_id, title, action, occurred_at)
  select id, user_id, title, 'created', created_at from public.task where created_at is not null
  union all
  select id, completed_by_id, title, 'completed', completed_at from public.task
    where status = 'completed' and completed_at is not null;

create function public.record_task_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  focused boolean := false;
  completed boolean;
begin
  if tg_op = 'INSERT' then
    insert into public.task_activity(task_id,actor_id,title,action)
      values (new.id,coalesce(actor,new.user_id),new.title,'created');
    completed := new.status = 'completed';
  else
    if (to_jsonb(new) - 'updated_at') = (to_jsonb(old) - 'updated_at') then return new; end if;
    completed := new.status = 'completed' and old.status is distinct from new.status;
    focused := coalesce(new.time_spent_minutes,0) > coalesce(old.time_spent_minutes,0);
    if focused then
      insert into public.task_activity(task_id,actor_id,title,action) values (new.id,actor,new.title,'focused');
    elsif not completed then
      insert into public.task_activity(task_id,actor_id,title,action) values (new.id,actor,new.title,'updated');
    end if;
  end if;
  if completed then
    insert into public.task_activity(task_id,actor_id,title,action)
      values (new.id,coalesce(actor,new.completed_by_id),new.title,'completed');
  end if;
  return new;
end;
$$;
revoke execute on function public.record_task_activity() from public, anon, authenticated;
create trigger record_task_activity after insert or update on public.task
  for each row execute function public.record_task_activity();
