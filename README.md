# FoodLoop

> **Good food deserves another chance.**

FoodLoop is a surplus-food redistribution platform. Restaurants, grocery stores, bakeries and households list food they can't use; people and organisations who can collect it request it, and the donor approves. Food that would have been thrown away gets eaten instead.

## Purpose and the Sustainable Development Goals

- **SDG 2: Zero Hunger.** Moves good food to people and organisations that need it, the same day.
- **SDG 12: Responsible Consumption and Production** (target 12.3, halving food waste). Catches edible surplus at the moment it appears, before it reaches a bin.

## Features

**Public**
- Editorial home page: hero, impact figures, featured donations, "how it works", AI-assisted listing section, SDG section.
- **Explore Food:** real listings with search (food, donor, area), category and area filters, sorting (recently added, pickup deadline), urgency badges, loading / empty / error states.
- **Donation details:** photo, description, storage and allergen information, pickup instructions, similar donations.

**Donors**
- **Donate Food:** validated form with live preview, photo upload (location metadata is stripped in the browser before upload), "Improve with AI" description helper (see limitations), private pickup address and notes.
- **Dashboard:** your donations with status, quantity left, pending requests, edit and cancel.
- **Incoming requests:** approve, reject, or mark collected, each with a confirmation. The database prevents approving more than what is left.

**Receivers**
- Request food with a quantity and message; track **Pending, Approved, Rejected, Collected**.
- The **exact pickup address is revealed only after approval**, and hidden again once collected or cancelled.

**Everyone**
- Email/password sign-up (Donor or Receiver), login, logout, password reset, protected routes.
- **Notifications** (new request, approved, rejected, collected, cancelled), with an unread badge and live updates when Supabase Realtime is on.

> The "Impact" link in the navigation scrolls to the impact section of the home page.

## Technology

React 19, Vite, Tailwind CSS v4, React Router, Framer Motion, Lucide React, and **Supabase** (Postgres with Row Level Security, Auth, Storage, Realtime).

## Run it locally

**Requirements:** Node.js 20.19+ (or 22.12+) and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Without any Supabase setup the site still runs: Home works, and Explore shows clearly labelled *sample listings*. Logging in, publishing and requesting need Supabase (below).

Other commands: `npm run build` (production build into `dist/`), `npm run preview` (serve the build locally).

## Connect Supabase (needed for accounts, real listings and requests)

Full step-by-step instructions are in **[`supabase/README.md`](supabase/README.md)**. In short:

1. Create a project at <https://supabase.com>.
2. Copy `.env.example` to `.env` and fill in two values from *Project Settings, API*:
   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
   Use only the **publishable / anon** key. Never the `secret` or `service_role` key (the app refuses to start with one). `.env` is git-ignored.
3. In the Supabase **SQL Editor**, run these files **once, in this order**:
   1. `supabase/migrations/20261128000000_phase1_foundation.sql` (tables, security rules, signup trigger)
   2. `supabase/migrations/20261129000000_phase2_listings.sql` (photo storage, create/edit donation)
   3. `supabase/migrations/20261130000000_phase3_requests.sql` (requests, approval, notifications)
4. Verify the security rules by running `supabase/tests/rls_verification.sql`, `phase2_verification.sql` and `phase3_verification.sql`. Every row should say PASS.
5. Authentication settings: Site URL `http://localhost:5173`, redirect URL `http://localhost:5173/**`; for quick testing switch "Confirm email" off.
6. Restart `npm run dev` (Vite reads `.env` only at startup).

To make an admin (optional): `update public.profiles set role = 'admin' where email = 'you@example.com';`

## How a donation moves through the system

1. A **donor** publishes food (photo + public listing; the exact address goes to a separate private table).
2. A **receiver** requests an amount. The donor is notified.
3. The donor **approves** (the amount is reserved and the receiver can now see the address) or **rejects**.
4. After pickup the donor marks it **collected**; when everything is collected the donation is **completed**.

## Security design

- Every table has Row Level Security; the browser only holds the public key.
- Exact addresses live in `donation_private_details`, readable only by the donor and an *approved* receiver.
- Status changes, reserved quantity and notifications are enforced by database triggers and functions, so a modified frontend can't over-approve, skip steps, forge notifications, or read private data.

## Project structure

```
src/
  pages/        Home, Explore, Donate, Details, Dashboard, Edit, Login, Register, password pages
  components/   ui, layout, home, explore, donate, details, requests, notifications, dashboard, auth
  services/     all Supabase calls (auth, profiles, donations, requests, notifications, storage)
  hooks/        data hooks (listings, requests, notifications, auth)
  context/      AuthContext, NotificationsContext
  lib/          pure logic: validation, mapping, error messages (unit-testable)
  data/         bundled sample listings and form options
supabase/
  migrations/   the three SQL files above
  tests/        SQL verification scripts
```

## Known limitations

- **The AI description helper is a template, not a real AI.** It tidies the donor's own notes and says "Demo mode" in the UI. `src/lib/aiDescription.js` is the one function to replace with a server-side AI call.
- Distances and a "Nearest" sort aren't available for real listings (no location data is stored).
- No contact details are exchanged: approved receivers get the donor's name, the address and notes.
- Donation photos can't be changed when editing (cancel and re-share instead).
- Expired donations aren't auto-closed by a scheduled job; approval is simply blocked after the deadline.
- Donor and Receiver are separate account types.
- Impact figures on the home page are illustrative; no real impact records are generated yet.
- The SQL files and the live Supabase behaviour were verified by static checks and scripted tests, not by an automated browser test suite.

## License

Built for a hackathon. Add a licence of your choice before publishing.
