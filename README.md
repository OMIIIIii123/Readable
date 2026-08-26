# The Archive

A publishable article site. You write and manage entries at `/admin`
(password-protected); anyone can read published entries at `/`. No visitor
accounts — this is a single-author site, multi-reader.

Stack: Next.js (frontend + API routes) · Supabase (Postgres database, free
tier) · Vercel (hosting, free tier).

---

## 1. Create the database (Supabase — free)

1. Go to https://supabase.com, sign up, and create a new project. Pick any
   name/region; the free tier is enough for this.
2. Once the project is ready, open the **SQL Editor** and run:

```sql
create table articles (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  slug text unique not null,
  excerpt text default '',
  body text not null default '',
  tags text[] default '{}',
  published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table articles enable row level security;

create policy "public can read published articles"
on articles for select
using (published = true);
```

   This creates the table and locks it down so anonymous visitors can only
   ever read rows where `published = true`. Your admin writes bypass this
   using the service role key (below), which never reaches the browser.

3. In **Project Settings → API**, copy four values — you'll need them in
   step 3:
   - `Project URL` → used for both `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (keep this one secret —
     don't commit it, don't share it)

## 2. Push this project to GitHub

1. Create a new, empty repository on GitHub (public or private, doesn't
   matter).
2. From this folder:

```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

## 3. Deploy to Vercel (free)

1. Go to https://vercel.com, sign up with your GitHub account.
2. Click **Add New → Project**, and import the repository you just pushed.
3. Before deploying, open **Environment Variables** and add all six from
   `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD` — pick your own password
   - `SESSION_SECRET` — generate one locally with `openssl rand -hex 32`,
     or any long random string
4. Click **Deploy**. In a couple of minutes you'll have a live URL like
   `https://your-project.vercel.app`.

That's it — it's live. Visit `/admin/login`, sign in with your
`ADMIN_PASSWORD`, and write your first entry. Every future `git push` to
`main` auto-redeploys.

## 4. Optional: a real domain

Vercel gives you a free `.vercel.app` subdomain out of the box. If you want
`yourname.com` instead, buy a domain anywhere (Namecheap, Google Domains,
etc.) and add it under the project's **Settings → Domains** in Vercel —
free to connect, you only pay the domain registrar.

---

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the same six values
npm run dev
```

Visit `http://localhost:3000`. Admin is at `http://localhost:3000/admin`.

## How writing works

- `/admin/new` — write a new entry, then **publish** (goes live immediately)
  or **save as draft** (stays hidden from `/`).
- `/admin` — see everything you've written, edit or delete any entry.
- Editing a published entry updates it live; there's no separate preview
  step — publish means public now.
- Fully usable from a phone browser — the admin forms are the same
  responsive layout as the public site.
