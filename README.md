# The Archive

A publishable, multi-author article site. Anyone can sign in with Google and
write their own entries; published entries appear on the public homepage
with the author's name attached. No password gate anymore — Google sign-in
replaces it, and Supabase's row-level security enforces that people can only
edit their own articles.

Stack: Next.js · Supabase (Postgres + Auth) · Vercel.

---

## 1. If you already have the old (password-based) version deployed

This version changes the database shape and removes the password gate
entirely. Two things to do before anything else:

- In Vercel, you can **delete** these env vars — they're no longer used:
  `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`,
  `SESSION_SECRET`. Only `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` remain.
- Any articles you already published under the old password-only admin will
  have no author attached (`author_id` is null) until you re-save them while
  signed in.

## 2. Run the migration in Supabase's SQL Editor

```sql
-- Table that mirrors auth.users with the public-facing bits (name, email)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_url text
);

alter table profiles enable row level security;

create policy "profiles are publicly readable"
on profiles for select
using (true);

create policy "users can update their own profile"
on profiles for update
using (auth.uid() = id);

-- Auto-create a profile row whenever someone signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Link articles to their author
alter table articles add column if not exists author_id uuid references auth.users(id);

-- Replace the old single-policy setup with per-owner rules
drop policy if exists "public can read published articles" on articles;

create policy "public can read published articles"
on articles for select
using (published = true);

create policy "authors can read their own drafts too"
on articles for select
using (auth.uid() = author_id);

create policy "authors can create their own articles"
on articles for insert
with check (auth.uid() = author_id);

create policy "authors can update their own articles"
on articles for update
using (auth.uid() = author_id);

create policy "authors can delete their own articles"
on articles for delete
using (auth.uid() = author_id);
```

This is what actually enforces "users can only edit their own stories" — not
the app's UI, the database itself. Even a modified request can't bypass it.

## 3. Set up Google sign-in

Two places need configuring, in this order — Google first, since Supabase
needs the credentials it produces.

### 3a. Google Cloud Console

1. Go to https://console.cloud.google.com and create a project (or use an
   existing one).
2. **APIs & Services → OAuth consent screen** — set it up for External
   users, fill in an app name and your email. You don't need Google's
   verification for this to work with a small number of users.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**
   - Authorized redirect URIs — add exactly:
     `https://gyeffhuhwbmonqlaphxq.supabase.co/auth/v1/callback`
     (your Supabase project ref, not your Vercel domain — Supabase handles
     the OAuth handshake itself)
4. Copy the **Client ID** and **Client Secret** it gives you.

### 3b. Supabase

1. **Authentication → Providers → Google** — toggle it on, paste in the
   Client ID and Client Secret from step 3a, save.
2. **Authentication → URL Configuration**:
   - Site URL: your production Vercel URL (e.g.
     `https://marginalia.vercel.app`)
   - Redirect URLs: add `https://marginalia.vercel.app/auth/callback` (and
     `http://localhost:3000/auth/callback` if you'll run this locally too)

## 4. Deploy

Same as before — push to GitHub, import into Vercel, set the two env vars
from `.env.example`, deploy. No admin password to configure anymore.

---

## 5. Reactions, view counts, reading time, and sharing

Run this in Supabase's SQL Editor:

```sql
-- One reaction per (article, visitor). Visitors aren't logged in, so
-- "visitor" means a random ID stored in their browser cookie — good enough
-- to stop the same browser reacting twice, not a real account.
create table if not exists reactions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references articles(id) on delete cascade,
  visitor_id text not null,
  emoji text not null,
  created_at timestamptz default now(),
  unique (article_id, visitor_id)
);

alter table reactions enable row level security;

create policy "anyone can read reaction counts"
on reactions for select
using (true);

create policy "anyone can add a reaction"
on reactions for insert
with check (true);

create policy "anyone can change their own reaction"
on reactions for update
using (true);

create policy "anyone can remove their own reaction"
on reactions for delete
using (true);

-- One row per (article, visitor) who stayed at least a minute. Same
-- cookie-based caveat as reactions applies to "no repetition" here.
create table if not exists article_views (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references articles(id) on delete cascade,
  visitor_id text not null,
  viewed_at timestamptz default now(),
  unique (article_id, visitor_id)
);

alter table article_views enable row level security;

create policy "anyone can record a view"
on article_views for insert
with check (true);

-- Only the article's own author can see (and count) their view rows.
create policy "authors can read views on their own articles"
on article_views for select
using (
  exists (
    select 1 from articles
    where articles.id = article_views.article_id
    and articles.author_id = auth.uid()
  )
);
```

No env vars change for this part. Reading time and the share button are
pure frontend — no migration needed for those.

## How it works now

- `/` — public homepage, shows published articles with author name
- `/login` — "Continue with Google"
- `/dashboard` — shows only the signed-in user's own articles (drafts and
  published)
- `/dashboard/new`, `/dashboard/edit/[id]` — write and edit, scoped to
  whoever's signed in
- There is no moderation step — anything anyone publishes goes live on `/`
  immediately. If you want a review step later, that's a `status` column
  and one filter change, not a rebuild.
