# FoodLoop

> Good food deserves another chance.

Food rescue platform supporting SDG 2 (Zero Hunger) and SDG 12 (Responsible Consumption and Production).

**Status:** Home page built. Other pages are labelled placeholders. No backend yet (Supabase comes later).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into /dist
```

Requires Node 20.19+ (or 22.12+) for Vite 7.

## Structure

```
src/
  main.jsx                 Entry: Router + reduced-motion config
  App.jsx                  Route map (one place to see every page)
  index.css                Tailwind v4 import + design tokens (@theme) + base styles
  components/
    layout/                Layout, Navbar, Footer, ScrollManager
    ui/                    Button, Badge, Container, Section, SectionHeading, FoodImage, Logo
    donations/             DonationCard (reused by Explore later)
    home/                  Hero, ImpactStats, FeaturedDonations, HowItWorks, AIRescue, SDGImpact
  pages/                   HomePage, ComingSoonPage (temporary), NotFoundPage
  data/                    donations.js, site.js (sample data, swapped for Supabase later)
  hooks/ lib/              usePageTitle, cn
```

## Design system

Tokens live in `src/index.css` under `@theme` and become Tailwind utilities.

| Token | Value | Use |
| --- | --- | --- |
| `forest` | #174B35 | Headlines, primary buttons, dark sections |
| `fresh` | #6FAF78 | Accents on dark surfaces only (low contrast on light) |
| `ivory` | #F8F7F1 | Page background |
| `ink` | #1C2922 | Body text, footer |
| `citrus` | #F2A65A | Primary CTA, urgency, active-link underline |
| `forest-deep`, `sand` | derived | Dark section, image placeholder |

Type: Instrument Serif (display) and Hanken Grotesk (UI/body), loaded from Google Fonts in `index.html`.

## Images

Photos are Unsplash URLs in `src/data/donations.js` and the home components. `FoodImage` falls back to a
neutral placeholder if one fails to load. For production, download your chosen photos into `public/images/` and
point the data at `/images/...`.
