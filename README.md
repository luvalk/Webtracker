# Growth OS — Personal Command Centre

A mobile-first personal goals tracker built with React + Vite. It includes a daily checklist, progress dashboard, body/weight log, income and expense log, trading journal, daily reflection, JSON/CSV exports, and optional Supabase cloud sync.

## Quick start on your phone

The easiest workflow is to upload these files into a GitHub repository, then import that repository into Vercel. You can do all of this in your mobile browser, though a laptop is more convenient for editing lots of files.

1. Create a GitHub repository, for example `growth-os`.
2. Upload the files and folders from this project. Keep the folder structure intact.
3. In Vercel, choose **Add New → Project**, import the GitHub repository, and deploy. Vercel should detect Vite automatically.
4. To start in local-only mode, no environment variables are required. The app will run, but its data is stored only in that browser on that device.

## Enable cloud accounts and sync (recommended)

1. Create a Supabase project on the free tier.
2. Open the project's **SQL Editor** and run the contents of `supabase.sql`.
3. In Supabase project settings, find the project URL and the publishable key (or legacy anon key).
4. In Vercel → your project → **Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable/anon key
5. Apply them to Production (and Preview if you want), save, then redeploy.
6. Open the deployed website, go to **Settings → Cloud sync & account**, create an account, and sign in. Confirm your email if Supabase email confirmation is enabled.

Only the publishable/anon key belongs in frontend environment variables. **Never** expose a Supabase `service_role` key in the website or GitHub repository. The SQL policies restrict database rows to the authenticated owner.

### Important data note

The app keeps a local browser copy and synchronizes the current dataset to Supabase after changes. If you have already built up local-only data before enabling Supabase, export a JSON backup first. When you first sign in, the app seeds the cloud record from the current local copy if no cloud record exists. Once you use the app on multiple devices, avoid editing it simultaneously on both devices because this starter version syncs the whole data payload and does not merge concurrent changes.

## Local development

Requires Node.js 20+.

```bash
npm install
npm run dev
```

To test a production build:

```bash
npm run build
npm run preview
```

## Features

- Dark charcoal and emerald green responsive UI
- Daily tasks, categories, priorities, durations and completion history
- 14-day completion chart and consistency counter
- Weight check-ins and habit prompts
- Income/expense log and cash-flow totals
- Trade journal with setup, direction, entry/exit, risk, P/L and lessons
- Dated nightly reflections
- JSON backup and CSV export
- Optional Supabase email/password authentication and per-user row-level security

## Limitations of this starter

- Reminders/push notifications are not included.
- Trade records are manually entered; no broker connection or live market data.
- Financial logs are not connected to a bank or M-Pesa.
- Local-only mode does not sync across devices. Browser storage can be cleared; export backups regularly.
- This is a personal tracker, not financial or medical advice.
