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

---

# Phase 2: real donation listings

| File | What it is | When to run it |
| --- | --- | --- |
| `migrations/20261129000000_phase2_listings.sql` | Photo storage bucket + security policies, the photo-link guard, and the `create_donation` / `update_donation` functions | Once, **after** the Phase 1 migration |
| `tests/phase2_verification.sql` | Tests the Phase 2 rules with throw-away users, then deletes them | After the Phase 2 migration |

## What needs manual setup

**Nothing in the dashboard, if the migration succeeds.** It creates the storage bucket itself. Do this:

1. SQL Editor -> New query -> paste `migrations/20261129000000_phase2_listings.sql` -> **Run**. Expect "Success. No rows returned."
2. Open **Storage** in the sidebar. You should see a bucket named **`food-images`** marked *Public*. Click it, then the settings (gear) icon: file size limit **5 MB**, allowed MIME types **image/jpeg, image/png, image/webp**.
3. Run `tests/phase2_verification.sql` the same way. Every row should say **PASS** (failures sort to the top).

### Only if step 1 fails on the bucket line (permissions)

Create the bucket by hand, then run the migration again (it is safe to re-run and will add the policies):

1. **Storage** -> **New bucket**.
2. Name: `food-images`. Turn **Public bucket** ON.
3. Expand **Additional settings** (or "Restrict file size / MIME types"): set the file size limit to **5 MB** and allowed MIME types to `image/jpeg,image/png,image/webp`.
4. **Create bucket**, then re-run the migration.

## Try it end to end

You need two accounts (use two browsers, or one normal and one private window). Turn **Confirm email** OFF in Authentication -> Providers -> Email while testing so signup logs you straight in.

1. Sign up as a **Donor** at `/register` (this account shares food).
2. Go to **Donate Food**. Click **Fill with example data** and add a photo (or fill the form by hand).
3. Click **Publish Donation**. A "Your donation is live" dialog appears.
4. Open **Explore Food**: your donation is listed, with your photo and no "Sample listing" label. **Refresh the page**: it is still there (it is stored in the database).
5. Click it: the details page shows your data. The exact address is **not** shown to anyone but you.
6. Open **Dashboard**: your donation is under "Your donations" with status, quantity, created date and request count. Try **Edit** (change the title, Save) and **Cancel** (it disappears from Explore).
7. Sign up a second account as a **Receiver**. Check Explore: they see your active donation, and on its details page there is no address and no edit controls. A cancelled donation is gone for them.
8. Check the database: Table Editor -> `donations` (public data), `donation_private_details` (the address). Storage -> `food-images` -> a folder named after your user id holds the photo.

## Notes

- **Photos:** uploaded images are re-encoded in the browser before upload, which removes all hidden metadata (GPS location, camera, time) and shrinks large photos. The bucket is *public read*: anyone who has an exact photo URL can open it, but file names are random and the bucket cannot be browsed. Listings themselves are only served to signed-in members.
- **Sample listings:** the bundled demo cards only appear (clearly labelled "Sample listing") if Supabase is not configured, the visitor is signed out, or the database has no donations yet. Real data always replaces them.
- **Distance / "Nearest":** the database stores no location coordinates yet, so real listings show the area only and the "Nearest" sort is hidden until location support exists.

---

# Phase 3: requests, approval, pickup details, notifications

| File | What it is | When to run it |
| --- | --- | --- |
| `migrations/20261130000000_phase3_requests.sql` | Reserved-quantity tracking, the approval/cancel/collect rules, notification writers, request functions, the incoming-requests view, Realtime for notifications | Once, **after** Phase 1 and Phase 2 |
| `tests/phase3_verification.sql` | Tests all of the above with throw-away users, then deletes them | After the Phase 3 migration |

## Manual setup

1. SQL Editor -> New query -> paste `migrations/20261130000000_phase3_requests.sql` -> **Run**. Expect "Success. No rows returned." (It must run after the Phase 1 and Phase 2 migrations.)
2. Run `tests/phase3_verification.sql`. Every row must say **PASS**.
3. Phase 3 changes two Phase 1 safety triggers, so **re-run `tests/rls_verification.sql` and `tests/phase2_verification.sql`** too. They should still be all PASS. (Two Phase 1 checks were updated because receivers now legitimately have trigger-written notifications.)
4. **Realtime (optional, for live notifications):** the migration adds `notifications` to the `supabase_realtime` publication. To confirm: Database -> Publications -> `supabase_realtime` -> `notifications` should be ticked. If Realtime is switched off for your project (Project Settings -> API -> Realtime), notifications still work: they refresh when the page loads and when you return to the tab.

Nothing else needs clicking. No new tables, no new storage, no new environment variables.

## What happens in the database

- **Reserved quantity.** `donations.quantity_reserved` is how much has been promised to approved requests. People see *what is left* (total minus reserved). Browsers cannot write this column.
- **Approve.** A trigger locks the donation row, then checks it is still available, not past its deadline, and that the request fits in what is left. Only then does it reserve the amount. When everything is reserved the donation becomes `reserved` and leaves Explore. Two approvals at the same instant queue on the lock, so the second sees the first's amount.
- **Cancel (by the receiver).** An approved request's amount is released and the donation re-opens.
- **Collected (by the donor).** The request becomes `collected`. When everything is reserved and every approved request is collected, the donation becomes `completed`.
- **Donor cancels a donation.** Its pending and approved requests are cancelled and those receivers are notified.
- **Status order** is enforced by the database, not the app: donor: pending -> approved | rejected, approved -> collected. Receiver: pending | approved -> cancelled. Nothing else.
- **Notifications** are written by database triggers only (browsers cannot insert them): request received (donor), approved / rejected / collected (receiver), request cancelled (donor), donation cancelled (receivers).

## Test it end to end

You need a donor account and two receiver accounts (use separate browsers or private windows). Turn "Confirm email" OFF in Authentication -> Providers -> Email while testing.

**Test A, receiver.**
1. Sign up as a **Receiver** (receiver 1) and open **Explore Food**. Open a donation made by your donor.
2. Click **Request This Food**, enter a quantity (try more than what is left to see the check), tick the pickup box, send.
3. The details page now shows "Your request" with status **Pending approval**. Open **Dashboard**: it is under "Your requests" as **Pending approval**. There is no address anywhere.

**Test B, donor.**
1. Log in as the donor. The navbar's Dashboard link shows an orange unread badge. **Dashboard** -> **Notifications** has "New request", and **Incoming requests** shows it with the receiver's name and type.
2. Click **Approve**, confirm. The status becomes **Approved**. On the donation, the quantity left drops by what you approved.
3. Open the donation itself: "This is your donation" shows the exact address (only you can see it).

**Test C, receiver after approval.**
1. Log back in as receiver 1. A notification says the request was approved. The details page and the dashboard card now show **Your pickup details**: exact address, private notes, instructions, deadline.

**Test D, security.**
1. Log in as receiver 2 (who never asked). Open the same donation: no address, no request panel from receiver 1, nothing about other people's requests.
2. Have receiver 2 request it too, but do not approve. They still see no address.
3. In the donor's dashboard, approve receiver 2's request for more than what is left: it is refused ("There isn't enough left to approve").
4. As a **different donor** (new donor account) you cannot see or act on these requests at all.
5. Run `tests/phase3_verification.sql` for the full automated version.

**Test E, collection.**
1. As the donor, click **Mark as collected** on the approved request, confirm.
2. Both dashboards show **Collected**. In Supabase: Table Editor -> `donation_requests` (status `collected`) and `donations` (`quantity_reserved`, and status `completed` if everything was reserved and collected). The receiver no longer sees the address.

## Known limitations

- **No contact details are shared.** Signup does not collect a phone number, so approved receivers get the donor's name, the exact address and the pickup notes, and nothing else.
- **Impact records** are not created yet (needs a sensible meals/weight conversion).
- **Expired donations** are not auto-closed by a scheduled job. Their pending requests simply stay pending, and approval is blocked after the deadline.
- **Simultaneous approvals** rely on a row lock. The verification script cannot test two requests at the same instant.
- **Realtime** has not been exercised here; the fallback (refresh on load and tab focus) is the dependable path.
- Receivers and donors are separate account types; a receiver cannot donate.
