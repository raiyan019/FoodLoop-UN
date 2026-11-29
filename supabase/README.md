# FoodLoop backend setup (Phase 1)

Everything in this folder is run by YOU, once, in your own Supabase project.

| File | What it is | When to run it |
| --- | --- | --- |
| `migrations/20261128000000_phase1_foundation.sql` | Creates the tables, security rules and the signup trigger | Once, first |
| `tests/rls_verification.sql` | Tests the security rules with throw-away users, then deletes them | After the migration, and again after any change to the rules |

## 1. Create the Supabase project

1. Go to <https://supabase.com> and sign in (a free account is enough).
2. **New project**. Choose an organisation, a name (e.g. `foodloop`), a strong database password (save it somewhere; you will not need it in this app), and the region closest to you.
3. Wait about a minute for it to finish setting up.

## 2. Run the migration

1. In the dashboard, open **SQL Editor** (left sidebar) and click **New query**.
2. Open `supabase/migrations/20261128000000_phase1_foundation.sql` from this repo, copy **all** of it, paste it into the editor.
3. Click **Run**. You should see "Success. No rows returned."
4. Check: **Table Editor** should now list `profiles`, `donations`, `donation_requests`, `donation_private_details`, `notifications`, `impact_records`, each showing an RLS badge.

If it fails, the whole script is rolled back (it runs in one transaction), so nothing is half-applied. Read the error, fix, run again. It is safe to re-run.

## 3. Get your project URL and key

Dashboard -> **Project Settings** -> **API** (or **API Keys**):

- **Project URL**, like `https://abcdxyz.supabase.co`
- **Publishable key** (starts `sb_publishable_`), or on older projects the **anon** key.

Do **not** use the `secret` or `service_role` key anywhere in this project.

## 4. Add them to the app

In the project root (next to `package.json`):

```bash
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env`:

```
VITE_SUPABASE_URL=https://abcdxyz.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

Install the client library and restart the dev server (Vite only reads `.env` at startup):

```bash
npm install @supabase/supabase-js
npm run dev
```

`.env` is already in `.gitignore`. Check with `git check-ignore -v .env` (it should print a rule).

## 5. Auth settings (Authentication in the dashboard)

- **URL Configuration** -> Site URL: `http://localhost:5173`. Add `http://localhost:5173/**` under Redirect URLs. (Add your deployed URL here too when you deploy, or confirmation and reset links will not work there.)
- **Sign In / Providers -> Email**: keep "Confirm email" ON for real use. For quick local testing you may switch it OFF so signup logs you straight in. The app handles both.
- **Password policy**: set the minimum length to 8 to match the form.
- Confirmation and reset links use PKCE: open them in the **same browser** you signed up from.
- The built-in email sender is rate-limited (a few emails per hour). If signups say "too many emails", wait, or use custom SMTP later.

## 6. Verify the security rules (important)

1. SQL Editor -> New query -> paste `supabase/tests/rls_verification.sql` -> **Run**.
2. The result grid lists every check; failures sort to the top. **Every row should say PASS.**
3. It creates users ending `@rls-test.foodloop.invalid` and deletes them itself. It never touches real data.

Paste any FAIL rows back to your developer: a FAIL means a security rule is not behaving as intended.

## 7. Making an admin

Admins cannot be created from the website. Sign up normally, then in SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Notes on the design

- Roles: signup can request `donor` or `receiver` only. Anything else becomes `receiver`. Users cannot change their own role from the browser.
- Exact addresses live in `donation_private_details`, readable only by the donor and a receiver whose request is **approved**.
- Notifications and impact records are written by backend code only, which arrives in a later phase. Browsers can only read them.
- The `public_donor_profiles` view is intentionally "security definer" (Supabase's linter may flag it). It exposes only donor name and organisation, never email or phone.
