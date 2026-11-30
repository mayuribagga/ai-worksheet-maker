-- Premium subscriptions, and editing saved worksheets.
-- Run after 0006 in the Supabase SQL Editor.

-- ---------------------------------------------------------------------------
-- Subscriptions: one row per user who has started checkout with Stripe.
-- ---------------------------------------------------------------------------
-- Stripe is the source of truth. This table is a copy kept up to date by
-- Stripe's webhooks (src/app/api/stripe/webhook), so the site can check
-- someone's plan without calling Stripe on every page.
create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  -- Stripe's status: active, trialing, past_due, canceled, unpaid,
  -- incomplete, incomplete_expired or paused. "none" before checkout ends.
  status text not null default 'none',
  price_id text,
  -- When the current paid month ends (the next renewal date).
  current_period_end timestamptz,
  -- When a cancelled subscription will end, if the user has cancelled.
  cancel_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "Users can view their own subscription"
  on public.subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- There are no insert, update or delete policies on purpose: only the
-- server, using the secret key after checking with Stripe, can change a
-- subscription. Users can't make themselves Premium from the browser.

-- Whether the signed-in user has Premium right now. A subscription whose
-- payment failed (past_due) keeps Premium while Stripe retries the card;
-- if every retry fails, Stripe cancels it and Premium ends.
create function public.is_premium()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.subscriptions s
     where s.user_id = auth.uid()
       and s.status in ('active', 'trialing', 'past_due')
       and (s.current_period_end is null or s.current_period_end > now())
  );
$$;

revoke execute on function public.is_premium() from public, anon;
grant execute on function public.is_premium() to authenticated;

-- Counts one generation for the signed-in user. Premium members have no
-- limit: their generations are still counted, and the function returns null.
-- Free users get the same daily limit as before: the function returns how
-- many they have left after this one, or -1 if they're at the limit.
create or replace function public.use_generation()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  daily_limit constant integer := 10;
  today date := (now() at time zone 'America/Toronto')::date;
  used integer;
begin
  if public.is_premium() then
    update public.profiles
       set generations_today = case when generations_date = today then generations_today + 1 else 1 end,
           generations_date = today
     where id = auth.uid();
    return null;
  end if;

  -- One statement, so two requests at the same moment can't both slip through.
  update public.profiles
     set generations_today = case when generations_date = today then generations_today + 1 else 1 end,
         generations_date = today
   where id = auth.uid()
     and (generations_date <> today or generations_today < daily_limit)
  returning generations_today into used;

  if used is null then
    return -1;
  end if;
  return daily_limit - used;
end;
$$;

-- How many generations the signed-in user has left today, without using
-- one (null for Premium). Shown on the generator before they start.
create function public.generations_left()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_premium() then null
    else greatest(0, 10 - case when p.generations_date = (now() at time zone 'America/Toronto')::date then p.generations_today else 0 end)
  end
  from public.profiles p
  where p.id = auth.uid();
$$;

revoke execute on function public.generations_left() from public, anon;
grant execute on function public.generations_left() to authenticated;

-- ---------------------------------------------------------------------------
-- Editing worksheets: users can change the title and content of their own
-- worksheets, but not who owns them or what grade, subject or topic they're for.
-- ---------------------------------------------------------------------------
alter table public.worksheets
  add column edited_at timestamptz;

create policy "Users can update their own worksheets"
  on public.worksheets for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke update on public.worksheets from authenticated;
grant update (title, content, edited_at) on public.worksheets to authenticated;
