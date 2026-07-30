# LifeLink

LifeLink is a React + Vite blood donor, blood bank, and seeker application backed by Supabase Auth, Postgres, and Realtime.

## Supabase setup

1. Create a Supabase project.
2. In **Project Settings → API**, copy the Project URL and the publishable key (or legacy `anon` key). Do not use the `service_role` / secret key in this frontend.
3. In **SQL Editor**, run the full [`supabase/schema.sql`](./supabase/schema.sql) script.
   For an already configured project, run [`supabase/migrations/20261129_camps_and_accepted_contacts.sql`](./supabase/migrations/20261129_camps_and_accepted_contacts.sql) instead to publish camps and add accepted-seeker contact access.
4. In **Authentication → Sign In / Providers → Email**, turn **off** **Confirm email** to allow account creation and email/password sign-in without email verification. The setting is controlled by Supabase and cannot be disabled by the client app.
5. In **Authentication → URL Configuration**, set the local site URL to `http://localhost:5173` and add it to the allowed redirect URLs.
6. Create a `.env.local` file in the project root:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   VITE_DEMO_MODE=false
   ```

7. Restart the dev server after changing environment variables:

   ```bash
   npm install
   npm run dev
   ```

   Open `http://localhost:5173`, register with an email and password, then sign in using those credentials. With **Confirm email** disabled, signup should create a session immediately. If the app says Supabase email confirmation is enabled, revisit step 4 and check that the setting is off.

### Admin account

Register the intended admin account normally, then promote only that account from **SQL Editor** (replace the email):

```sql
begin;
alter table public.profiles disable trigger profiles_protect_role;
update public.profiles set role = 'admin' where email = 'admin@example.com';
alter table public.profiles enable trigger profiles_protect_role;
commit;
```

Sign out and back in after promotion.

## Local checks

```bash
npm run lint
npm run build
npm run preview
```

## Deployment

Deploy the Vite app to Vercel or Netlify with build command `npm run build` and output directory `dist`. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as deployment environment variables, then add the deployed site URL to Supabase's Site URL and allowed redirect URLs.
