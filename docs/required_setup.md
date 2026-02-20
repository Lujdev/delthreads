# Required Setup (User Actions)

This file lists the exact actions you need to do outside the codebase so the new OAuth + preview flow works.

## 1) Create local env file

Create `C:\Users\luisj\Desktop\Programacion\delthreads\.env.local` with:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
META_APP_ID=YOUR_THREADS_APP_ID
META_APP_SECRET=YOUR_THREADS_APP_SECRET
META_REDIRECT_URI=http://localhost:3000/api/threads/callback
META_THREADS_SCOPES=threads_basic,threads_delete
```

Notes:
- To use delete endpoint now, your app token must include `threads_delete`.
- Do not expose `SUPABASE_SERVICE_ROLE_KEY` or `META_APP_SECRET` in client code.

## 2) Supabase Auth settings

In Supabase project `delthreads` (`mjdbhgzpcyycynuchvzs`):
- Go to Auth -> URL Configuration.
- Set `Site URL` to `http://localhost:3000`.
- Add redirect URL: `http://localhost:3000/login`.
- Add redirect URL: `http://localhost:3000/dashboard`.

## 3) Meta Threads app settings

In Meta Developer Dashboard for your Threads app:
- Add valid OAuth redirect URI exactly as `META_REDIRECT_URI`.
- If using Vercel, use `https://delthreads.vercel.app/api/threads/callback` and avoid typos in domain.
- In Threads OAuth configuration, if save fails, also set:
  - Deauthorize callback URL: `https://delthreads.vercel.app/deauthorize`
  - Data deletion callback URL: `https://delthreads.vercel.app/data-deletion`
- Ensure app mode/permissions allow your test account to authorize.
- Ensure delete permission is available for your app and requested in scopes.
- Reconnect Threads from dashboard after scope changes to refresh token permissions.

## 4) Run and test

Run:

```bash
pnpm dev
```

Test flow:
1. Open `http://localhost:3000/login`.
2. Sign in with Supabase email auth.
3. Open dashboard and click `Connect Threads`.
4. Complete Meta OAuth.
5. Run `Posts preview` with filters and verify results.
6. Select posts, confirm permanent action, and run delete.
7. Confirm quota counters update after deletion.

## 5) Troubleshooting

- `Invalid OAuth state`: restart flow from dashboard and avoid opening callback URL directly.
- `Missing env var`: verify `.env.local` keys and restart `pnpm dev`.
- `No Threads account connected`: finish OAuth once before running preview.
- `Threads API error`: verify app permissions, test user access, and redirect URI exact match.
- `Redirect URIs: specify OAuth redirect URI`: confirm callback is exact and saved as an item in Meta input (not plain text only).
- Delete fails with permission error: confirm token includes `threads_delete`, then reconnect Threads.
- No quota available: Threads allows max 100 deletions per rolling 24 hours per account.
