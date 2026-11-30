-- English as a subject, a language for each worksheet, and the Premium
-- community library. Run after 0007 in the Supabase SQL Editor.

alter table public.worksheets
  drop constraint worksheets_subject_check,
  add constraint worksheets_subject_check check (
    subject in (
      'math',
      'english',
      'french',
      'french-immersion',
      'science',
      'social-studies',
      'history',
      'geography',
      'history-geography'
    )
  );

-- The language a worksheet is written in. Science, Social Studies, History
-- and Geography can be made in English or in French (for French Immersion).
alter table public.worksheets
  add column language text not null default 'en' check (language in ('en', 'fr'));

update public.worksheets
   set language = 'fr'
 where subject in ('french', 'french-immersion');

-- Who can see a worksheet. Defaults to private; the app sends the owner's choice.
alter table public.worksheets
  add column visibility text not null default 'private' check (visibility in ('private', 'community')),
  add column published_at timestamptz;

create index worksheets_community_idx
  on public.worksheets (published_at desc)
  where visibility = 'community';

-- Premium members can see worksheets that others have shared. Owners still
-- see all their own worksheets through the existing policy, and only owners
-- can change or delete them.
create policy "Premium members can view shared worksheets"
  on public.worksheets for select
  to authenticated
  using (visibility = 'community' and (select public.is_premium()));

-- Owners can also change whether a worksheet is shared.
revoke update on public.worksheets from authenticated;
grant update (title, content, edited_at, visibility, published_at) on public.worksheets to authenticated;
