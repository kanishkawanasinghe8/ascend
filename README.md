# Ascend

A personal tracker for calories, workouts, money and targets. Next.js on Vercel, data and sign-in in Supabase. It works in a browser and can be added to a phone's home screen.

## Run it on your computer

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # skip if .env.local already exists
npm run dev                  # http://localhost:3000
```

With the two Supabase values empty, the app shows read-only sample data.

## Supabase

1. Run `supabase/migrations/0001_init.sql` once in the SQL editor (new projects only).
2. Copy the project URL and publishable key into `.env.local`.
3. Under Authentication > URL Configuration, set the Site URL to your app's address and add `<address>/auth/callback` to the redirect URLs. Add `http://localhost:3000/auth/callback` for local work.
4. Create your account in the app, then turn off **Allow new users to sign up** so nobody else can register.

## Put it online

1. Push this folder to a GitHub repository (private is a sensible choice).
2. In Vercel, import the repository.
3. Add the four variables from `.env.example` under Environment Variables, then deploy. After changing any of them, redeploy.

## Install on your phone

Open the deployed address. iPhone: Share, then **Add to Home Screen**. Android: browser menu, then **Install app**.

## Where things live

| Path | What it holds |
|---|---|
| `src/app/(app)/` | One folder per screen, plus `actions.ts` for saving and deleting |
| `src/lib/stats.ts` | Calculations: estimated 1RM, volume, budget, progress, insight messages |
| `src/lib/data.ts` | Database reads |
| `src/app/globals.css` | Color theme and shared styles |
| `src/lib/config.ts` | App name, time zone, currency |
| `supabase/migrations/` | Database tables and privacy rules |

Add new database changes as a new file (`0002_...sql`) instead of editing the first.
